/**
 * Main Dashboard Module
 * Handles data fetching, UI updates, and user interactions
 */

class SLADashboard {
    constructor() {
        this.slaCalculator = new SLACalculator();
        this.chartUtils = new ChartUtils();
        this.simIntegration = new SIMIntegration();
        this.csvParser = new CSVParser();
        this.tickets = [];
        this.filteredTickets = [];
        this.refreshInterval = null;
        this.currentDataSource = 'sim'; // 'sim', 'csv', or 'mock'
        this.csvData = null;
        
        this.init();
    }

    /**
     * Initialize the dashboard
     */
    init() {
        this.setupEventListeners();
        this.setupAutoRefresh();
        this.loadInitialData();
        this.setupHighDPICanvas();
    }

    /**
     * Setup event listeners for UI interactions
     */
    setupEventListeners() {
        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refreshData();
        });

        // Filter controls
        document.getElementById('statusFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('slaFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        // Data source controls
        document.getElementById('dataSourceSelect').addEventListener('change', (e) => {
            this.switchDataSource(e.target.value);
        });

        document.getElementById('csvFileInput').addEventListener('change', (e) => {
            this.handleCSVUpload(e.target.files[0]);
        });

        document.getElementById('downloadTemplateBtn').addEventListener('click', () => {
            this.downloadCSVTemplate();
        });

        // Handle window resize for responsive charts
        window.addEventListener('resize', () => {
            this.debounce(() => {
                this.setupHighDPICanvas();
                this.updateCharts();
            }, 250)();
        });
    }

    /**
     * Setup automatic refresh every 5 minutes
     */
    setupAutoRefresh() {
        this.refreshInterval = setInterval(() => {
            this.refreshData();
        }, 5 * 60 * 1000); // 5 minutes
    }

    /**
     * Load initial data
     */
    async loadInitialData() {
        this.showLoading(true);
        
        try {
            // Start with mock data by default
            this.loadMockData();
        } catch (error) {
            console.error('Error loading initial data:', error);
            // Fallback to mock data if anything fails
            this.loadMockData();
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Load mock data for demonstration
     */
    loadMockData() {
        const now = new Date();
        const mockTickets = [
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
            },
            {
                id: 'BXT-004',
                status: 'Pending',
                severity: 'SEV2.5',
                priority: 'SEV2.5',
                created: new Date(now.getTime() - 3 * 60 * 60 * 1000), // 3 hours ago
                title: 'Database connection timeout during business hours',
                assignee: 'alice.brown',
                source: 'SIM'
            },
            {
                id: 'BXT-005',
                status: 'Assigned',
                severity: 'SEV2',
                priority: 'SEV2',
                created: new Date(now.getTime() - 30 * 60 * 1000), // 30 minutes ago
                title: 'Security vulnerability in automation framework',
                assignee: 'charlie.davis',
                source: 'SIM'
            },
            {
                id: 'BXT-006',
                status: 'Work In Progress',
                severity: 'SEV3',
                priority: 'SEV3',
                created: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
                title: 'Memory leak in background monitoring service',
                assignee: 'diana.miller',
                source: 'SIM'
            },
            {
                id: 'BXT-007',
                status: 'Researching',
                severity: 'SEV3',
                priority: 'SEV3',
                created: new Date(now.getTime() - 25 * 60 * 60 * 1000), // 25 hours ago (breached)
                title: 'Integration failure with external ticketing API',
                assignee: 'evan.taylor',
                source: 'SIM'
            },
            {
                id: 'BXT-008',
                status: 'Pending',
                severity: 'SEV5',
                priority: 'SEV5',
                created: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
                title: 'Documentation update for new automation features',
                assignee: 'fiona.clark',
                source: 'SIM'
            }
        ];

        this.processTicketData(mockTickets);
    }

    /**
     * Process ticket data and update dashboard
     * @param {Array} ticketData - Raw ticket data
     */
    processTicketData(ticketData) {
        const processed = this.slaCalculator.processTickets(ticketData);
        this.tickets = processed.tickets;
        this.filteredTickets = [...this.tickets];
        
        this.updateMetrics(processed.metrics);
        this.updateTicketsTable();
        this.updateCharts();
        this.updateLastUpdated();
    }

    /**
     * Update metrics cards
     * @param {Object} metrics - Calculated metrics
     */
    updateMetrics(metrics) {
        document.getElementById('totalTickets').textContent = metrics.total;
        document.getElementById('withinSLA').textContent = metrics.withinSLA;
        document.getElementById('atRisk').textContent = metrics.atRisk;
        document.getElementById('breachedSLA').textContent = metrics.breached;
    }

    /**
     * Update tickets table
     */
    updateTicketsTable() {
        const tableBody = document.getElementById('ticketsTableBody');
        
        if (this.filteredTickets.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        <i class="fas fa-inbox"></i>
                        <h3>No tickets found</h3>
                        <p>Try adjusting your filters or refresh the data</p>
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = this.filteredTickets.map(ticket => {
            const sla = ticket.sla;
            return `
                <tr>
                    <td>
                        <strong>${ticket.id}</strong>
                        <br>
                        <small class="text-muted">${ticket.title || 'No title'}</small>
                    </td>
                    <td>
                        <span class="status ${this.getStatusClass(ticket.status)}">
                            ${ticket.status}
                        </span>
                    </td>
                    <td>
                        <span class="priority ${this.getPriorityClass(ticket.priority)}">
                            ${ticket.priority}
                        </span>
                    </td>
                    <td>${this.slaCalculator.formatDate(sla.createdDate)}</td>
                    <td>${this.slaCalculator.formatDate(sla.slaTarget)}</td>
                    <td>
                        <strong class="${this.getSLAStatusClass(sla.status)}">
                            ${sla.displayText}
                        </strong>
                    </td>
                    <td>
                        <span class="sla-status ${this.getSLAStatusClass(sla.status)}">
                            ${this.getSLAStatusText(sla.status)}
                        </span>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Update charts
     */
    updateCharts() {
        const canvas = document.getElementById('slaChart');
        if (!canvas) return;

        const metrics = this.calculateCurrentMetrics();
        this.chartUtils.createSLADonutChart(canvas, metrics);
    }

    /**
     * Calculate current metrics from filtered tickets
     * @returns {Object} - Current metrics
     */
    calculateCurrentMetrics() {
        return this.slaCalculator.calculateMetrics(this.filteredTickets);
    }

    /**
     * Apply filters to tickets
     */
    applyFilters() {
        const statusFilter = document.getElementById('statusFilter').value;
        const slaFilter = document.getElementById('slaFilter').value;

        this.filteredTickets = this.tickets.filter(ticket => {
            const statusMatch = statusFilter === 'all' || ticket.status === statusFilter;
            const slaMatch = slaFilter === 'all' || ticket.sla.status === slaFilter;
            
            return statusMatch && slaMatch;
        });

        this.updateTicketsTable();
        this.updateCharts();
        this.updateMetrics(this.calculateCurrentMetrics());
    }

    /**
     * Refresh data
     */
    async refreshData() {
        this.showLoading(true);
        
        try {
            if (this.useLiveData) {
                // Try to fetch fresh SIM data
                this.simIntegration.clearCache(); // Force fresh fetch
                const tickets = await this.simIntegration.fetchTickets();
                this.processTicketData(tickets);
            } else {
                // Simulate delay and reload mock data
                await this.delay(1000);
                this.loadMockData();
            }
        } catch (error) {
            console.error('Error refreshing data:', error);
            this.showError('Failed to refresh data. Please try again.');
            // Fallback to mock data if refresh fails
            this.loadMockData();
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Show/hide loading overlay
     * @param {boolean} show - Whether to show loading
     */
    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        if (show) {
            overlay.classList.add('active');
        } else {
            overlay.classList.remove('active');
        }
    }

    /**
     * Show error message
     * @param {string} message - Error message
     */
    showError(message) {
        // In a real implementation, you might want to show a toast or modal
        console.error(message);
        alert(message);
    }

    /**
     * Update last updated timestamp
     */
    updateLastUpdated() {
        const now = new Date();
        document.getElementById('lastUpdated').textContent = now.toLocaleTimeString();
    }

    /**
     * Setup high DPI canvas
     */
    setupHighDPICanvas() {
        const canvas = document.getElementById('slaChart');
        if (canvas) {
            this.chartUtils.setupHighDPICanvas(canvas);
        }
    }

    /**
     * Get CSS class for ticket status
     * @param {string} status - Ticket status
     * @returns {string} - CSS class
     */
    getStatusClass(status) {
        const statusClasses = {
            'Assigned': 'status-assigned',
            'Researching': 'status-researching',
            'Work In Progress': 'status-wip',
            'Pending': 'status-pending'
        };
        return statusClasses[status] || '';
    }

    /**
     * Get CSS class for priority/severity
     * @param {string} priority - Priority/Severity level
     * @returns {string} - CSS class
     */
    getPriorityClass(priority) {
        const priorityClasses = {
            'SEV2': 'priority-high',
            'SEV2.5': 'priority-high',
            'SEV3': 'priority-medium',
            'SEV4': 'priority-medium',
            'SEV5': 'priority-low',
            // Legacy support
            'Critical': 'priority-high',
            'High': 'priority-high',
            'Medium': 'priority-medium',
            'Low': 'priority-low'
        };
        return priorityClasses[priority] || 'priority-medium';
    }

    /**
     * Get CSS class for SLA status
     * @param {string} status - SLA status
     * @returns {string} - CSS class
     */
    getSLAStatusClass(status) {
        const statusClasses = {
            'within': 'sla-within',
            'at-risk': 'sla-at-risk',
            'breached': 'sla-breached'
        };
        return statusClasses[status] || 'sla-within';
    }

    /**
     * Get display text for SLA status
     * @param {string} status - SLA status
     * @returns {string} - Display text
     */
    getSLAStatusText(status) {
        const statusTexts = {
            'within': 'Within SLA',
            'at-risk': 'At Risk',
            'breached': 'Breached'
        };
        return statusTexts[status] || 'Unknown';
    }

    /**
     * Utility function to create delays
     * @param {number} ms - Milliseconds to delay
     * @returns {Promise} - Promise that resolves after delay
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Debounce function to limit function calls
     * @param {Function} func - Function to debounce
     * @param {number} wait - Wait time in milliseconds
     * @returns {Function} - Debounced function
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Switch data source
     * @param {string} source - Data source ('sim', 'csv', 'mock')
     */
    async switchDataSource(source) {
        this.currentDataSource = source;
        
        if (source === 'csv' && !this.csvData) {
            // Prompt user to upload CSV if none is loaded
            alert('Please upload a CSV file first');
            document.getElementById('dataSourceSelect').value = 'mock';
            this.currentDataSource = 'mock';
            return;
        }
        
        this.showLoading(true);
        
        try {
            switch (source) {
                case 'sim':
                    const tickets = await this.simIntegration.fetchTickets();
                    this.processTicketData(tickets);
                    break;
                case 'csv':
                    this.processTicketData(this.csvData);
                    break;
                case 'mock':
                default:
                    this.loadMockData();
                    break;
            }
        } catch (error) {
            console.error('Error switching data source:', error);
            this.showError(`Failed to load ${source} data. Falling back to mock data.`);
            this.loadMockData();
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Handle CSV file upload
     * @param {File} file - Uploaded CSV file
     */
    async handleCSVUpload(file) {
        if (!file) return;
        
        // Validate file
        const validation = this.csvParser.validateFile(file);
        if (!validation.valid) {
            this.showError(`Invalid CSV file: ${validation.errors.join(', ')}`);
            return;
        }
        
        if (validation.warnings.length > 0) {
            console.warn('CSV warnings:', validation.warnings);
        }
        
        this.showLoading(true);
        
        try {
            // Parse CSV file
            const tickets = await this.csvParser.parseFile(file);
            
            if (tickets.length === 0) {
                throw new Error('No valid tickets found in CSV file');
            }
            
            // Store CSV data
            this.csvData = tickets;
            
            // Switch to CSV data source
            document.getElementById('dataSourceSelect').value = 'csv';
            this.currentDataSource = 'csv';
            
            // Process and display data
            this.processTicketData(tickets);
            
            // Show success message
            this.showSuccess(`Successfully loaded ${tickets.length} tickets from CSV file`);
            
        } catch (error) {
            console.error('Error processing CSV file:', error);
            this.showError(`Failed to process CSV file: ${error.message}`);
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Show success message
     * @param {string} message - Success message
     */
    showSuccess(message) {
        // Create a temporary success notification
        const notification = document.createElement('div');
        notification.className = 'notification success';
        notification.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: '#d4edda',
            color: '#155724',
            padding: '15px 20px',
            borderRadius: '8px',
            border: '1px solid #c3e6cb',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            zIndex: '10000',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            maxWidth: '400px',
            animation: 'slideInRight 0.3s ease-out'
        });
        
        // Remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease-in';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            }
        }, 5000);
    }

    /**
     * Download CSV template
     */
    downloadCSVTemplate() {
        this.csvParser.downloadTemplate();
    }

    /**
     * Cleanup resources
     */
    destroy() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new SLADashboard();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (window.dashboard) {
        window.dashboard.destroy();
    }
});
