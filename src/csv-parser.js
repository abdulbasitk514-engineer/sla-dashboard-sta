/**
 * CSV Parser Module
 * Handles CSV file parsing and data transformation for SLA dashboard
 */

class CSVParser {
    constructor() {
        this.expectedColumns = [
            'id', 'ticket_id', 'ticketId',
            'status', 'state',
            'priority', 'severity', 'sev',
            'created', 'created_date', 'createdDate', 'opened',
            'title', 'summary', 'description',
            'assignee', 'assigned_to', 'assignedTo', 'owner'
        ];
    }

    /**
     * Parse CSV file and return ticket data
     * @param {File} file - CSV file object
     * @returns {Promise<Array>} - Array of parsed tickets
     */
    async parseFile(file) {
        try {
            const text = await this.readFileAsText(file);
            const tickets = this.parseCSVText(text);
            console.log(`Successfully parsed ${tickets.length} tickets from CSV`);
            return tickets;
        } catch (error) {
            console.error('Error parsing CSV file:', error);
            throw new Error(`Failed to parse CSV file: ${error.message}`);
        }
    }

    /**
     * Read file as text
     * @param {File} file - File object
     * @returns {Promise<string>} - File content as text
     */
    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (event) => {
                resolve(event.target.result);
            };
            
            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };
            
            reader.readAsText(file);
        });
    }

    /**
     * Parse CSV text content
     * @param {string} csvText - CSV content as string
     * @returns {Array} - Array of parsed tickets
     */
    parseCSVText(csvText) {
        const lines = csvText.trim().split('\n');
        
        if (lines.length < 2) {
            throw new Error('CSV file must contain at least a header row and one data row');
        }

        const headers = this.parseCSVLine(lines[0]);
        const columnMapping = this.createColumnMapping(headers);
        
        console.log('Detected columns:', headers);
        console.log('Column mapping:', columnMapping);

        const tickets = [];
        
        for (let i = 1; i < lines.length; i++) {
            try {
                const values = this.parseCSVLine(lines[i]);
                
                if (values.length === 0 || values.every(v => !v.trim())) {
                    continue; // Skip empty lines
                }
                
                const ticket = this.transformRowToTicket(values, columnMapping, headers);
                
                if (ticket && ticket.id) {
                    tickets.push(ticket);
                }
            } catch (error) {
                console.warn(`Error parsing line ${i + 1}:`, error.message);
                // Continue parsing other lines
            }
        }

        return tickets;
    }

    /**
     * Parse a single CSV/TSV line, handling quoted values and separators
     * @param {string} line - CSV/TSV line
     * @returns {Array} - Array of values
     */
    parseCSVLine(line) {
        // Auto-detect separator (tab or comma)
        const separator = line.includes('\t') ? '\t' : ',';
        
        const values = [];
        let current = '';
        let inQuotes = false;
        let i = 0;

        while (i < line.length) {
            const char = line[i];
            const nextChar = line[i + 1];

            if (char === '"') {
                if (inQuotes && nextChar === '"') {
                    // Escaped quote
                    current += '"';
                    i += 2;
                } else {
                    // Toggle quote state
                    inQuotes = !inQuotes;
                    i++;
                }
            } else if (char === separator && !inQuotes) {
                // End of field
                values.push(current.trim());
                current = '';
                i++;
            } else {
                current += char;
                i++;
            }
        }

        // Add the last field
        values.push(current.trim());

        return values;
    }

    /**
     * Create column mapping from headers to expected fields
     * @param {Array} headers - CSV headers
     * @returns {Object} - Column mapping object
     */
    createColumnMapping(headers) {
        const mapping = {};
        
        headers.forEach((header, index) => {
            const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '');
            
            // Map to standard field names - Updated for SIM export format
            if (this.matchesField(normalizedHeader, ['issueid', 'id', 'ticketid', 'ticket_id'])) {
                mapping.id = index;
            } else if (this.matchesField(normalizedHeader, ['shortid', 'short_id'])) {
                mapping.shortId = index;
            } else if (this.matchesField(normalizedHeader, ['issueurl', 'issue_url', 'url'])) {
                mapping.url = index;
            } else if (this.matchesField(normalizedHeader, ['status', 'state', 'currentstatus'])) {
                mapping.status = index;
            } else if (this.matchesField(normalizedHeader, ['severity', 'priority', 'sev', 'prio'])) {
                mapping.priority = index;
            } else if (this.matchesField(normalizedHeader, ['createdate', 'created', 'createddate', 'opened', 'createdat', 'datecreated'])) {
                mapping.created = index;
            } else if (this.matchesField(normalizedHeader, ['lastupdateddate', 'lastupdate', 'updated', 'modified'])) {
                mapping.lastUpdated = index;
            } else if (this.matchesField(normalizedHeader, ['title', 'summary', 'subject', 'description', 'issue'])) {
                mapping.title = index;
            } else if (this.matchesField(normalizedHeader, ['assigneeidentity', 'assignee', 'assignedto', 'owner', 'responsible', 'handler'])) {
                mapping.assignee = index;
            } else if (this.matchesField(normalizedHeader, ['assignedgroup', 'assigned_group', 'group', 'team'])) {
                mapping.assignedGroup = index;
            }
        });

        return mapping;
    }

    /**
     * Check if header matches any of the expected field names
     * @param {string} header - Normalized header
     * @param {Array} fieldNames - Array of possible field names
     * @returns {boolean} - True if matches
     */
    matchesField(header, fieldNames) {
        return fieldNames.some(field => 
            header.includes(field) || field.includes(header)
        );
    }

    /**
     * Transform CSV row to ticket object
     * @param {Array} values - Row values
     * @param {Object} mapping - Column mapping
     * @param {Array} headers - Original headers
     * @returns {Object} - Ticket object
     */
    transformRowToTicket(values, mapping, headers) {
        const ticket = {
            source: 'CSV'
        };

        // Map SIM export fields specifically
        ticket.id = this.getValue(values, mapping.id) || this.getValue(values, mapping.shortId) || `CSV-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        ticket.shortId = this.getValue(values, mapping.shortId) || ticket.id;
        ticket.url = this.getValue(values, mapping.url) || '';
        ticket.status = this.normalizeStatus(this.getValue(values, mapping.status) || 'Unknown');
        ticket.priority = this.normalizePriority(this.getValue(values, mapping.priority) || 'SEV3');
        ticket.severity = ticket.priority; // Use priority as severity
        ticket.created = this.parseDate(this.getValue(values, mapping.created)) || new Date();
        ticket.lastUpdated = this.parseDate(this.getValue(values, mapping.lastUpdated)) || ticket.created;
        ticket.title = this.getValue(values, mapping.title) || 'No title provided';
        ticket.assignee = this.getValue(values, mapping.assignee) || 'Unassigned';
        ticket.assignedGroup = this.getValue(values, mapping.assignedGroup) || 'Unknown';

        // Add any additional fields that weren't mapped
        headers.forEach((header, index) => {
            if (!Object.values(mapping).includes(index)) {
                const fieldName = header.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const value = this.getValue(values, index);
                if (value) {
                    ticket[fieldName] = value;
                }
            }
        });

        return ticket;
    }

    /**
     * Get value from array with bounds checking
     * @param {Array} values - Values array
     * @param {number} index - Index to get
     * @returns {string} - Value or empty string
     */
    getValue(values, index) {
        if (index === undefined || index < 0 || index >= values.length) {
            return '';
        }
        return values[index] ? values[index].trim() : '';
    }

    /**
     * Normalize status values
     * @param {string} status - Raw status
     * @returns {string} - Normalized status
     */
    normalizeStatus(status) {
        if (!status) return 'Unknown';
        
        const statusLower = status.toLowerCase();
        
        if (statusLower.includes('assign')) return 'Assigned';
        if (statusLower.includes('research') || statusLower.includes('investigating')) return 'Researching';
        if (statusLower.includes('progress') || statusLower.includes('wip') || statusLower.includes('working')) return 'Work In Progress';
        if (statusLower.includes('pending') || statusLower.includes('waiting')) return 'Pending';
        if (statusLower.includes('open') || statusLower.includes('new')) return 'Assigned';
        if (statusLower.includes('closed') || statusLower.includes('resolved') || statusLower.includes('complete')) return 'Closed';
        
        return status; // Return original if no match
    }

    /**
     * Normalize priority/severity values
     * @param {string} priority - Raw priority
     * @returns {string} - Normalized priority
     */
    normalizePriority(priority) {
        if (!priority) return 'SEV3';
        
        const priorityLower = priority.toLowerCase();
        
        // Handle numeric severities
        if (priorityLower.includes('1') || priorityLower.includes('sev1')) return 'SEV1';
        if (priorityLower.includes('2') || priorityLower.includes('sev2')) {
            // Check for daytime/business hours indicators
            if (priorityLower.includes('day') || priorityLower.includes('business')) {
                return 'SEV2.5';
            }
            return 'SEV2';
        }
        if (priorityLower.includes('3') || priorityLower.includes('sev3')) return 'SEV3';
        if (priorityLower.includes('4') || priorityLower.includes('sev4')) return 'SEV4';
        if (priorityLower.includes('5') || priorityLower.includes('sev5')) return 'SEV5';
        
        // Handle text priorities
        if (priorityLower.includes('critical') || priorityLower.includes('urgent')) return 'SEV2';
        if (priorityLower.includes('high')) return 'SEV2.5';
        if (priorityLower.includes('medium') || priorityLower.includes('normal')) return 'SEV3';
        if (priorityLower.includes('low')) return 'SEV4';
        if (priorityLower.includes('trivial') || priorityLower.includes('minor')) return 'SEV5';
        
        return 'SEV3'; // Default to SEV3
    }

    /**
     * Parse date string to Date object
     * @param {string} dateStr - Date string
     * @returns {Date|null} - Parsed date or null
     */
    parseDate(dateStr) {
        if (!dateStr) return null;
        
        // Try various date formats
        const formats = [
            // ISO formats
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
            /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/,
            /^\d{4}-\d{2}-\d{2}/,
            // US formats
            /^\d{1,2}\/\d{1,2}\/\d{4}/,
            /^\d{1,2}-\d{1,2}-\d{4}/,
            // European formats
            /^\d{1,2}\.\d{1,2}\.\d{4}/,
            // Timestamp
            /^\d{10,13}$/
        ];

        // Try parsing as timestamp first
        if (/^\d{10,13}$/.test(dateStr)) {
            const timestamp = parseInt(dateStr);
            const date = new Date(timestamp > 9999999999 ? timestamp : timestamp * 1000);
            if (!isNaN(date.getTime())) {
                return date;
            }
        }

        // Try parsing as regular date
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            return date;
        }

        console.warn(`Could not parse date: ${dateStr}`);
        return null;
    }

    /**
     * Validate CSV file before parsing
     * @param {File} file - File to validate
     * @returns {Object} - Validation result
     */
    validateFile(file) {
        const result = {
            valid: true,
            errors: [],
            warnings: []
        };

        // Check file type
        if (!file.type.includes('csv') && !file.name.toLowerCase().endsWith('.csv')) {
            result.warnings.push('File does not appear to be a CSV file');
        }

        // Check file size (limit to 10MB)
        if (file.size > 10 * 1024 * 1024) {
            result.valid = false;
            result.errors.push('File size exceeds 10MB limit');
        }

        // Check if file is empty
        if (file.size === 0) {
            result.valid = false;
            result.errors.push('File is empty');
        }

        return result;
    }

    /**
     * Generate sample CSV template matching SIM export format
     * @returns {string} - CSV template content
     */
    generateTemplate() {
        const headers = [
            'IssueId',
            'IssueUrl',
            'Severity',
            'ShortId',
            'Title',
            'Status',
            'AssigneeIdentity',
            'AssignedGroup',
            'CreateDate',
            'LastUpdatedDate'
        ];

        const sampleData = [
            [
                'P12345678',
                'https://t.corp.amazon.com/issues/P12345678',
                'SEV2',
                'BXT-001',
                'Critical system outage in BXT automation pipeline',
                'Assigned',
                'john.doe',
                'BXT-SupportToolsAutomation',
                '2025-09-10T10:00:00Z',
                '2025-09-10T11:30:00Z'
            ],
            [
                'P12345679',
                'https://t.corp.amazon.com/issues/P12345679',
                'SEV3',
                'BXT-002',
                'Performance degradation in support tools API',
                'Work In Progress',
                'jane.smith',
                'BXT-SupportToolsAutomation',
                '2025-09-09T14:30:00Z',
                '2025-09-10T09:15:00Z'
            ],
            [
                'P12345680',
                'https://t.corp.amazon.com/issues/P12345680',
                'SEV4',
                'BXT-003',
                'Dashboard UI improvements for mobile devices',
                'Researching',
                'bob.wilson',
                'BXT-SupportToolsAutomation',
                '2025-09-08T09:15:00Z',
                '2025-09-09T16:45:00Z'
            ]
        ];

        let csv = headers.join('\t') + '\n'; // Use tab separator to match SIM export
        sampleData.forEach(row => {
            csv += row.join('\t') + '\n';
        });

        return csv;
    }

    /**
     * Download sample CSV template
     */
    downloadTemplate() {
        const csv = this.generateTemplate();
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sla-dashboard-template.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        window.URL.revokeObjectURL(url);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CSVParser;
} else {
    window.CSVParser = CSVParser;
}
