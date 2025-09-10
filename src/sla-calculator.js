/**
 * SLA Calculator Module
 * Handles SLA calculations, time tracking, and business logic
 */

class SLACalculator {
    constructor() {
        // SLA definitions based on severity levels
        this.slaDefinitions = {
            'SEV2': { 
                targetHours: 4, 
                slaHours: 24, 
                businessHours: false,
                description: "SEV2 - 4 Hour Target; SLA is 24 Hours"
            },
            'SEV2.5': { 
                targetHours: 4, 
                slaHours: 24, 
                businessHours: true,
                description: "SEV2.5 (Daytime SEV2) - 4 Hour Target; SLA is 24 Hours"
            },
            'SEV3': { 
                targetHours: 72, 
                slaHours: 72, 
                businessHours: true, 
                businessDays: 3,
                description: "SEV3 - 3 business days"
            },
            'SEV4': { 
                targetHours: 144, 
                slaHours: 144, 
                businessHours: true, 
                businessDays: 6,
                description: "SEV4 - 6 business days"
            },
            'SEV5': { 
                targetHours: 480, 
                slaHours: 480, 
                businessHours: true, 
                businessDays: 20,
                description: "SEV5 - 20 business days"
            }
        };

        // Business hours configuration (9 AM to 5 PM, Monday to Friday)
        this.businessHours = {
            start: 9, // 9 AM
            end: 17,  // 5 PM
            weekdays: [1, 2, 3, 4, 5] // Monday to Friday
        };
    }

    /**
     * Calculate SLA target time for a ticket
     * @param {Date} createdDate - When the ticket was created
     * @param {string} severity - Ticket severity (SEV2, SEV2.5, SEV3, SEV4, SEV5)
     * @returns {Date} - SLA target date
     */
    calculateSLATarget(createdDate, severity = 'SEV3') {
        const slaConfig = this.slaDefinitions[severity] || this.slaDefinitions['SEV3'];
        const targetDate = new Date(createdDate);

        if (slaConfig.businessHours) {
            if (slaConfig.businessDays) {
                // For business days calculation (SEV3, SEV4, SEV5)
                return this.addBusinessDays(targetDate, slaConfig.businessDays);
            } else {
                // For business hours calculation (SEV2.5)
                return this.addBusinessHours(targetDate, slaConfig.slaHours);
            }
        } else {
            // For 24/7 calculation (SEV2)
            targetDate.setHours(targetDate.getHours() + slaConfig.slaHours);
            return targetDate;
        }
    }

    /**
     * Add business hours to a date
     * @param {Date} startDate - Starting date
     * @param {number} hoursToAdd - Hours to add
     * @returns {Date} - Resulting date
     */
    addBusinessHours(startDate, hoursToAdd) {
        const result = new Date(startDate);
        let remainingHours = hoursToAdd;

        while (remainingHours > 0) {
            // If it's a weekend, move to next Monday
            if (!this.isBusinessDay(result)) {
                result.setDate(result.getDate() + 1);
                result.setHours(this.businessHours.start, 0, 0, 0);
                continue;
            }

            // If before business hours, move to start of business day
            if (result.getHours() < this.businessHours.start) {
                result.setHours(this.businessHours.start, 0, 0, 0);
            }

            // If after business hours, move to next business day
            if (result.getHours() >= this.businessHours.end) {
                result.setDate(result.getDate() + 1);
                result.setHours(this.businessHours.start, 0, 0, 0);
                continue;
            }

            // Calculate hours remaining in current business day
            const hoursLeftInDay = this.businessHours.end - result.getHours();
            const hoursToAddToday = Math.min(remainingHours, hoursLeftInDay);

            result.setHours(result.getHours() + hoursToAddToday);
            remainingHours -= hoursToAddToday;

            // If we still have hours to add, move to next business day
            if (remainingHours > 0) {
                result.setDate(result.getDate() + 1);
                result.setHours(this.businessHours.start, 0, 0, 0);
            }
        }

        return result;
    }

    /**
     * Add business days to a date
     * @param {Date} startDate - Starting date
     * @param {number} daysToAdd - Business days to add
     * @returns {Date} - Resulting date
     */
    addBusinessDays(startDate, daysToAdd) {
        const result = new Date(startDate);
        let remainingDays = daysToAdd;

        while (remainingDays > 0) {
            result.setDate(result.getDate() + 1);
            
            // Only count business days
            if (this.isBusinessDay(result)) {
                remainingDays--;
            }
        }

        // Set to end of business day for the final date
        result.setHours(this.businessHours.end - 1, 59, 59, 999);
        
        return result;
    }

    /**
     * Check if a date falls on a business day
     * @param {Date} date - Date to check
     * @returns {boolean} - True if business day
     */
    isBusinessDay(date) {
        return this.businessHours.weekdays.includes(date.getDay());
    }

    /**
     * Calculate time remaining until SLA breach
     * @param {Date} slaTarget - SLA target date
     * @param {Date} currentDate - Current date (defaults to now)
     * @returns {Object} - Time remaining information
     */
    calculateTimeRemaining(slaTarget, currentDate = new Date()) {
        const timeDiff = slaTarget.getTime() - currentDate.getTime();
        
        if (timeDiff <= 0) {
            return {
                isBreached: true,
                totalMinutes: 0,
                hours: 0,
                minutes: 0,
                displayText: 'BREACHED',
                status: 'breached'
            };
        }

        const totalMinutes = Math.floor(timeDiff / (1000 * 60));
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        // Determine status based on time remaining
        let status = 'within';
        if (totalMinutes <= 120) { // Less than 2 hours
            status = 'at-risk';
        }

        return {
            isBreached: false,
            totalMinutes,
            hours,
            minutes,
            displayText: this.formatTimeRemaining(hours, minutes),
            status
        };
    }

    /**
     * Format time remaining for display
     * @param {number} hours - Hours remaining
     * @param {number} minutes - Minutes remaining
     * @returns {string} - Formatted time string
     */
    formatTimeRemaining(hours, minutes) {
        if (hours === 0) {
            return `${minutes}m`;
        } else if (minutes === 0) {
            return `${hours}h`;
        } else {
            return `${hours}h ${minutes}m`;
        }
    }

    /**
     * Calculate SLA status for a ticket
     * @param {Object} ticket - Ticket object
     * @returns {Object} - SLA status information
     */
    calculateSLAStatus(ticket) {
        const createdDate = new Date(ticket.created);
        const severity = ticket.severity || ticket.priority || 'SEV3';
        const slaTarget = this.calculateSLATarget(createdDate, severity);
        const timeRemaining = this.calculateTimeRemaining(slaTarget);

        return {
            slaTarget,
            timeRemaining,
            severity,
            createdDate,
            ...timeRemaining
        };
    }

    /**
     * Process multiple tickets and calculate SLA metrics
     * @param {Array} tickets - Array of ticket objects
     * @returns {Object} - Processed tickets with SLA metrics
     */
    processTickets(tickets) {
        const processedTickets = tickets.map(ticket => ({
            ...ticket,
            sla: this.calculateSLAStatus(ticket)
        }));

        // Calculate summary metrics
        const metrics = this.calculateMetrics(processedTickets);

        return {
            tickets: processedTickets,
            metrics
        };
    }

    /**
     * Calculate summary metrics from processed tickets
     * @param {Array} processedTickets - Tickets with SLA data
     * @returns {Object} - Summary metrics
     */
    calculateMetrics(processedTickets) {
        const total = processedTickets.length;
        let withinSLA = 0;
        let atRisk = 0;
        let breached = 0;

        processedTickets.forEach(ticket => {
            switch (ticket.sla.status) {
                case 'within':
                    withinSLA++;
                    break;
                case 'at-risk':
                    atRisk++;
                    break;
                case 'breached':
                    breached++;
                    break;
            }
        });

        return {
            total,
            withinSLA,
            atRisk,
            breached,
            slaCompliance: total > 0 ? ((withinSLA + atRisk) / total * 100).toFixed(1) : 0
        };
    }

    /**
     * Get SLA configuration for a priority level
     * @param {string} priority - Priority level
     * @returns {Object} - SLA configuration
     */
    getSLAConfig(priority) {
        return this.slaDefinitions[priority] || this.slaDefinitions['Medium'];
    }

    /**
     * Format date for display
     * @param {Date} date - Date to format
     * @returns {string} - Formatted date string
     */
    formatDate(date) {
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Check if current time is within business hours
     * @param {Date} date - Date to check (defaults to now)
     * @returns {boolean} - True if within business hours
     */
    isWithinBusinessHours(date = new Date()) {
        if (!this.isBusinessDay(date)) {
            return false;
        }

        const hour = date.getHours();
        return hour >= this.businessHours.start && hour < this.businessHours.end;
    }

    /**
     * Get next business day
     * @param {Date} date - Starting date
     * @returns {Date} - Next business day
     */
    getNextBusinessDay(date) {
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        
        while (!this.isBusinessDay(nextDay)) {
            nextDay.setDate(nextDay.getDate() + 1);
        }
        
        return nextDay;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SLACalculator;
} else {
    window.SLACalculator = SLACalculator;
}
