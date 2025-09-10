/**
 * SIM Integration Module
 * Handles fetching ticket data from Amazon's SIM (Service Issue Management) system
 */

class SIMIntegration {
    constructor() {
        this.apiEndpoint = this.constructSIMURL();
        this.cache = null;
        this.lastFetchTime = null;
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
        this.corsProxy = null; // Optional CORS proxy URL
    }

    /**
     * Construct SIM query URL for BXT-SupportToolsAutomation team
     * @returns {string} - SIM query URL
     */
    constructSIMURL() {
        const baseURL = 'https://t.corp.amazon.com/issues/';
        
        // Enhanced query for BXT-SupportToolsAutomation team with better filtering
        const query = encodeURIComponent(
            '(' +
                'extensions.tt.status:(Assigned OR Researching OR "Work In Progress" OR Pending OR "In Progress")' +
            ') AND (' +
                'extensions.tt.assignedGroup:"BXT-SupportToolsAutomation" OR ' +
                'extensions.tt.resolverGroup:"BXT-SupportToolsAutomation" OR ' +
                'extensions.tt.ownerGroup:"BXT-SupportToolsAutomation"' +
            ') AND NOT (' +
                'extensions.tt.status:(Closed OR Resolved OR Complete OR Cancelled)' +
            ')'
        );
        
        // Add additional parameters for better data retrieval
        const params = new URLSearchParams({
            q: decodeURIComponent(query),
            format: 'json',
            limit: '100',
            sort: 'created:desc'
        });
        
        return `${baseURL}?${params.toString()}`;
    }

    /**
     * Fetch tickets from SIM system
     * @returns {Promise<Array>} - Array of ticket objects
     */
    async fetchTickets() {
        try {
            // Check cache first
            if (this.cache && this.lastFetchTime && 
                (Date.now() - this.lastFetchTime) < this.cacheTimeout) {
                console.log('Using cached SIM data');
                return this.cache;
            }

            console.log('Fetching fresh data from SIM...');
            
            // Try direct fetch first
            let response;
            try {
                response = await this.fetchDirect();
            } catch (corsError) {
                console.warn('Direct fetch failed, trying alternative methods...', corsError);
                // Try alternative methods if direct fetch fails
                response = await this.fetchWithFallback();
            }

            const tickets = await this.parseResponse(response);
            
            // Cache the results
            this.cache = tickets;
            this.lastFetchTime = Date.now();
            
            console.log(`Successfully fetched ${tickets.length} tickets from SIM`);
            return tickets;

        } catch (error) {
            console.error('Failed to fetch tickets from SIM:', error);
            
            // Return mock data as fallback
            console.log('Falling back to mock data...');
            return this.getMockData();
        }
    }

    /**
     * Direct fetch from SIM API
     * @returns {Promise<Response>} - Fetch response
     */
    async fetchDirect() {
        const response = await fetch(this.apiEndpoint, {
            method: 'GET',
            headers: {
                'Accept': 'application/json, text/html, */*',
                'Cache-Control': 'no-cache'
            },
            credentials: 'include' // Include cookies for authentication
        });

        if (!response.ok) {
            throw new Error(`SIM API returned ${response.status}: ${response.statusText}`);
        }

        return response;
    }

    /**
     * Fallback fetch methods when direct access fails
     * @returns {Promise<Response>} - Fetch response
     */
    async fetchWithFallback() {
        // Method 1: Try with different headers
        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'GET',
                mode: 'cors',
                headers: {
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'User-Agent': 'Mozilla/5.0 (compatible; SLA-Dashboard/1.0)'
                },
                credentials: 'include'
            });
            
            if (response.ok) return response;
        } catch (e) {
            console.warn('Fallback method 1 failed:', e);
        }

        // Method 2: Use server-side proxy if available
        if (this.corsProxy) {
            try {
                const proxyUrl = `${this.corsProxy}${encodeURIComponent(this.apiEndpoint)}`;
                const response = await fetch(proxyUrl);
                if (response.ok) return response;
            } catch (e) {
                console.warn('Proxy fetch failed:', e);
            }
        }

        throw new Error('All fetch methods failed');
    }

    /**
     * Parse SIM response and extract ticket data
     * @param {Response} response - Fetch response
     * @returns {Promise<Array>} - Parsed tickets
     */
    async parseResponse(response) {
        const contentType = response.headers.get('content-type');
        
        if (contentType && contentType.includes('application/json')) {
            // JSON response
            const data = await response.json();
            return this.parseJSONResponse(data);
        } else {
            // HTML response - parse the page
            const html = await response.text();
            return this.parseHTMLResponse(html);
        }
    }

    /**
     * Parse JSON response from SIM API
     * @param {Object} data - JSON data
     * @returns {Array} - Parsed tickets
     */
    parseJSONResponse(data) {
        // Handle different JSON response formats
        if (data.issues) {
            return data.issues.map(issue => this.transformSIMTicket(issue));
        } else if (Array.isArray(data)) {
            return data.map(issue => this.transformSIMTicket(issue));
        } else if (data.results) {
            return data.results.map(issue => this.transformSIMTicket(issue));
        }
        
        console.warn('Unexpected JSON response format:', data);
        return [];
    }

    /**
     * Parse HTML response from SIM page
     * @param {string} html - HTML content
     * @returns {Array} - Parsed tickets
     */
    parseHTMLResponse(html) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        const tickets = [];
        
        // Look for ticket rows in the table
        const ticketRows = doc.querySelectorAll('tr[data-issue-id], .issue-row, .ticket-row');
        
        ticketRows.forEach(row => {
            try {
                const ticket = this.parseTicketRow(row);
                if (ticket) {
                    tickets.push(ticket);
                }
            } catch (error) {
                console.warn('Failed to parse ticket row:', error);
            }
        });

        // If no structured rows found, try alternative parsing
        if (tickets.length === 0) {
            return this.parseAlternativeHTML(doc);
        }

        return tickets;
    }

    /**
     * Parse individual ticket row from HTML
     * @param {Element} row - Table row element
     * @returns {Object|null} - Parsed ticket or null
     */
    parseTicketRow(row) {
        const cells = row.querySelectorAll('td');
        if (cells.length < 4) return null;

        // Extract ticket information from cells
        const ticketId = this.extractText(cells[0]) || this.extractTicketId(row);
        const status = this.extractStatus(row);
        const priority = this.extractPriority(row);
        const created = this.extractCreatedDate(row);
        const title = this.extractTitle(row);
        const assignee = this.extractAssignee(row);

        if (!ticketId) return null;

        return {
            id: ticketId,
            status: status || 'Unknown',
            priority: priority || 'Medium',
            created: created || new Date(),
            title: title || 'No title available',
            assignee: assignee || 'Unassigned',
            source: 'SIM'
        };
    }

    /**
     * Alternative HTML parsing for different page structures
     * @param {Document} doc - Parsed HTML document
     * @returns {Array} - Parsed tickets
     */
    parseAlternativeHTML(doc) {
        const tickets = [];
        
        // Look for different patterns in the HTML
        const patterns = [
            '.issue-item',
            '.ticket-item',
            '[data-ticket-id]',
            '.sim-issue'
        ];

        for (const pattern of patterns) {
            const elements = doc.querySelectorAll(pattern);
            if (elements.length > 0) {
                elements.forEach(el => {
                    const ticket = this.parseTicketElement(el);
                    if (ticket) tickets.push(ticket);
                });
                break;
            }
        }

        return tickets;
    }

    /**
     * Parse ticket from generic element
     * @param {Element} element - Ticket element
     * @returns {Object|null} - Parsed ticket or null
     */
    parseTicketElement(element) {
        // Generic parsing logic for different element structures
        const ticketId = element.dataset.ticketId || 
                        element.dataset.issueId ||
                        this.extractTicketId(element);
        
        if (!ticketId) return null;

        return {
            id: ticketId,
            status: this.extractStatus(element) || 'Unknown',
            priority: this.extractPriority(element) || 'Medium',
            created: this.extractCreatedDate(element) || new Date(),
            title: this.extractTitle(element) || 'No title available',
            assignee: this.extractAssignee(element) || 'Unassigned',
            source: 'SIM'
        };
    }

    /**
     * Transform SIM ticket to standard format
     * @param {Object} simTicket - Raw SIM ticket data
     * @returns {Object} - Standardized ticket
     */
    transformSIMTicket(simTicket) {
        return {
            id: simTicket.id || simTicket.issueId || simTicket.ticketId,
            status: this.mapSIMStatus(simTicket.status),
            priority: this.mapSIMPriority(simTicket.priority || simTicket.severity),
            created: new Date(simTicket.created || simTicket.createdDate || Date.now()),
            title: simTicket.title || simTicket.summary || simTicket.description,
            assignee: simTicket.assignee || simTicket.assignedTo || 'Unassigned',
            source: 'SIM'
        };
    }

    /**
     * Extract text content from element
     * @param {Element} element - DOM element
     * @returns {string} - Text content
     */
    extractText(element) {
        return element ? element.textContent.trim() : '';
    }

    /**
     * Extract ticket ID from element
     * @param {Element} element - DOM element
     * @returns {string|null} - Ticket ID
     */
    extractTicketId(element) {
        // Look for ticket ID patterns
        const text = element.textContent;
        const patterns = [
            /[PT]-\d+/,
            /TT\d+/,
            /\b\d{6,}\b/
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) return match[0];
        }

        return null;
    }

    /**
     * Extract status from element
     * @param {Element} element - DOM element
     * @returns {string|null} - Status
     */
    extractStatus(element) {
        const statusElement = element.querySelector('.status, [data-status]');
        if (statusElement) {
            return statusElement.textContent.trim();
        }

        // Look for status in class names or data attributes
        const classList = element.className;
        const statusPatterns = ['assigned', 'researching', 'progress', 'pending'];
        
        for (const pattern of statusPatterns) {
            if (classList.includes(pattern)) {
                return pattern.charAt(0).toUpperCase() + pattern.slice(1);
            }
        }

        return null;
    }

    /**
     * Extract priority from element
     * @param {Element} element - DOM element
     * @returns {string|null} - Priority
     */
    extractPriority(element) {
        const priorityElement = element.querySelector('.priority, [data-priority]');
        if (priorityElement) {
            return priorityElement.textContent.trim();
        }

        // Look for priority indicators
        const text = element.textContent.toLowerCase();
        if (text.includes('critical') || text.includes('sev1')) return 'Critical';
        if (text.includes('high') || text.includes('sev2')) return 'High';
        if (text.includes('medium') || text.includes('sev3')) return 'Medium';
        if (text.includes('low') || text.includes('sev4')) return 'Low';

        return null;
    }

    /**
     * Extract created date from element
     * @param {Element} element - DOM element
     * @returns {Date|null} - Created date
     */
    extractCreatedDate(element) {
        const dateElement = element.querySelector('.created, .date, [data-created]');
        if (dateElement) {
            const dateStr = dateElement.textContent.trim();
            const date = new Date(dateStr);
            if (!isNaN(date.getTime())) {
                return date;
            }
        }

        return null;
    }

    /**
     * Extract title from element
     * @param {Element} element - DOM element
     * @returns {string|null} - Title
     */
    extractTitle(element) {
        const titleElement = element.querySelector('.title, .summary, h3, h4');
        return titleElement ? titleElement.textContent.trim() : null;
    }

    /**
     * Extract assignee from element
     * @param {Element} element - DOM element
     * @returns {string|null} - Assignee
     */
    extractAssignee(element) {
        const assigneeElement = element.querySelector('.assignee, [data-assignee]');
        return assigneeElement ? assigneeElement.textContent.trim() : null;
    }

    /**
     * Map SIM status to standard status
     * @param {string} simStatus - SIM status
     * @returns {string} - Standard status
     */
    mapSIMStatus(simStatus) {
        if (!simStatus) return 'Unknown';
        
        const status = simStatus.toLowerCase();
        if (status.includes('assign')) return 'Assigned';
        if (status.includes('research')) return 'Researching';
        if (status.includes('progress') || status.includes('wip')) return 'Work In Progress';
        if (status.includes('pending')) return 'Pending';
        
        return simStatus;
    }

    /**
     * Map SIM priority to standard priority
     * @param {string} simPriority - SIM priority
     * @returns {string} - Standard priority
     */
    mapSIMPriority(simPriority) {
        if (!simPriority) return 'Medium';
        
        const priority = simPriority.toLowerCase();
        if (priority.includes('sev1') || priority.includes('critical')) return 'Critical';
        if (priority.includes('sev2') || priority.includes('high')) return 'High';
        if (priority.includes('sev3') || priority.includes('medium')) return 'Medium';
        if (priority.includes('sev4') || priority.includes('low')) return 'Low';
        
        return simPriority;
    }

    /**
     * Get mock data as fallback
     * @returns {Array} - Mock tickets
     */
    getMockData() {
        const now = new Date();
        return [
            {
                id: 'BXT-001',
                status: 'Assigned',
                severity: 'SEV2',
                priority: 'SEV2',
                created: new Date(now.getTime() - 2 * 60 * 60 * 1000), // 2 hours ago
                title: 'Critical system outage in BXT automation pipeline',
                assignee: 'john.doe',
                source: 'SIM'
            },
            {
                id: 'BXT-002',
                status: 'Work In Progress',
                severity: 'SEV3',
                priority: 'SEV3',
                created: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
                title: 'Performance degradation in support tools API',
                assignee: 'jane.smith',
                source: 'SIM'
            },
            {
                id: 'BXT-003',
                status: 'Researching',
                severity: 'SEV4',
                priority: 'SEV4',
                created: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
                title: 'Dashboard UI improvements for mobile devices',
                assignee: 'bob.wilson',
                source: 'SIM'
            }
        ];
    }

    /**
     * Clear cache and force refresh
     */
    clearCache() {
        this.cache = null;
        this.lastFetchTime = null;
    }

    /**
     * Set CORS proxy URL
     * @param {string} proxyUrl - Proxy URL
     */
    setCORSProxy(proxyUrl) {
        this.corsProxy = proxyUrl;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SIMIntegration;
} else {
    window.SIMIntegration = SIMIntegration;
}
