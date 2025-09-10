/**
 * Chart Utilities Module
 * Handles chart creation and visualization using HTML5 Canvas
 */

class ChartUtils {
    constructor() {
        this.colors = {
            success: '#27ae60',
            warning: '#f39c12',
            danger: '#e74c3c',
            primary: '#3498db',
            secondary: '#95a5a6'
        };
    }

    /**
     * Create a donut chart for SLA status overview
     * @param {HTMLCanvasElement} canvas - Canvas element
     * @param {Object} data - Chart data
     */
    createSLADonutChart(canvas, data) {
        const ctx = canvas.getContext('2d');
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const outerRadius = Math.min(centerX, centerY) - 20;
        const innerRadius = outerRadius * 0.6;

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const total = data.total || 1;
        const segments = [
            { label: 'Within SLA', value: data.withinSLA, color: this.colors.success },
            { label: 'At Risk', value: data.atRisk, color: this.colors.warning },
            { label: 'Breached', value: data.breached, color: this.colors.danger }
        ];

        let currentAngle = -Math.PI / 2; // Start at top

        // Draw segments
        segments.forEach(segment => {
            if (segment.value > 0) {
                const segmentAngle = (segment.value / total) * 2 * Math.PI;
                
                // Draw segment
                ctx.beginPath();
                ctx.arc(centerX, centerY, outerRadius, currentAngle, currentAngle + segmentAngle);
                ctx.arc(centerX, centerY, innerRadius, currentAngle + segmentAngle, currentAngle, true);
                ctx.closePath();
                ctx.fillStyle = segment.color;
                ctx.fill();

                // Add subtle border
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();

                currentAngle += segmentAngle;
            }
        });

        // Draw center text
        this.drawCenterText(ctx, centerX, centerY, total, data.slaCompliance);

        // Draw legend
        this.drawLegend(ctx, canvas, segments, data);
    }

    /**
     * Draw center text for donut chart
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} centerX - Center X coordinate
     * @param {number} centerY - Center Y coordinate
     * @param {number} total - Total tickets
     * @param {number} compliance - SLA compliance percentage
     */
    drawCenterText(ctx, centerX, centerY, total, compliance) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Total tickets
        ctx.font = 'bold 24px Arial';
        ctx.fillStyle = '#2c3e50';
        ctx.fillText(total.toString(), centerX, centerY - 10);

        // Label
        ctx.font = '12px Arial';
        ctx.fillStyle = '#7f8c8d';
        ctx.fillText('Total Tickets', centerX, centerY + 10);

        // SLA Compliance
        ctx.font = 'bold 14px Arial';
        ctx.fillStyle = compliance >= 90 ? this.colors.success : 
                       compliance >= 70 ? this.colors.warning : this.colors.danger;
        ctx.fillText(`${compliance}% SLA`, centerX, centerY + 30);
    }

    /**
     * Draw legend for the chart
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {HTMLCanvasElement} canvas - Canvas element
     * @param {Array} segments - Chart segments
     * @param {Object} data - Chart data
     */
    drawLegend(ctx, canvas, segments, data) {
        const legendX = 20;
        let legendY = canvas.height - 80;
        const legendItemHeight = 20;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '12px Arial';

        segments.forEach(segment => {
            // Draw color box
            ctx.fillStyle = segment.color;
            ctx.fillRect(legendX, legendY - 6, 12, 12);

            // Draw text
            ctx.fillStyle = '#2c3e50';
            ctx.fillText(`${segment.label}: ${segment.value}`, legendX + 20, legendY);

            legendY += legendItemHeight;
        });
    }

    /**
     * Create a simple bar chart for ticket status distribution
     * @param {HTMLCanvasElement} canvas - Canvas element
     * @param {Object} statusData - Status distribution data
     */
    createStatusBarChart(canvas, statusData) {
        const ctx = canvas.getContext('2d');
        const padding = 40;
        const chartWidth = canvas.width - (padding * 2);
        const chartHeight = canvas.height - (padding * 2);

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const statuses = Object.keys(statusData);
        const maxValue = Math.max(...Object.values(statusData));
        const barWidth = chartWidth / statuses.length * 0.8;
        const barSpacing = chartWidth / statuses.length * 0.2;

        statuses.forEach((status, index) => {
            const value = statusData[status];
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + (index * (barWidth + barSpacing));
            const y = canvas.height - padding - barHeight;

            // Draw bar
            ctx.fillStyle = this.getStatusColor(status);
            ctx.fillRect(x, y, barWidth, barHeight);

            // Draw value on top of bar
            ctx.fillStyle = '#2c3e50';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(value.toString(), x + barWidth / 2, y - 5);

            // Draw status label
            ctx.fillStyle = '#7f8c8d';
            ctx.font = '10px Arial';
            ctx.save();
            ctx.translate(x + barWidth / 2, canvas.height - padding + 15);
            ctx.rotate(-Math.PI / 4);
            ctx.fillText(status, 0, 0);
            ctx.restore();
        });
    }

    /**
     * Get color for ticket status
     * @param {string} status - Ticket status
     * @returns {string} - Color code
     */
    getStatusColor(status) {
        const statusColors = {
            'Assigned': '#3498db',
            'Researching': '#95a5a6',
            'Work In Progress': '#f39c12',
            'Pending': '#7f8c8d'
        };
        return statusColors[status] || this.colors.secondary;
    }

    /**
     * Create a timeline chart showing SLA targets
     * @param {HTMLCanvasElement} canvas - Canvas element
     * @param {Array} tickets - Array of tickets with SLA data
     */
    createSLATimelineChart(canvas, tickets) {
        const ctx = canvas.getContext('2d');
        const padding = 40;
        const chartWidth = canvas.width - (padding * 2);
        const chartHeight = canvas.height - (padding * 2);

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (tickets.length === 0) {
            this.drawEmptyState(ctx, canvas, 'No tickets to display');
            return;
        }

        // Sort tickets by SLA target time
        const sortedTickets = tickets
            .filter(ticket => ticket.sla && ticket.sla.slaTarget)
            .sort((a, b) => new Date(a.sla.slaTarget) - new Date(b.sla.slaTarget))
            .slice(0, 10); // Show only first 10 tickets

        if (sortedTickets.length === 0) {
            this.drawEmptyState(ctx, canvas, 'No SLA data available');
            return;
        }

        const now = new Date();
        const earliestTime = new Date(Math.min(now.getTime(), new Date(sortedTickets[0].sla.slaTarget).getTime()));
        const latestTime = new Date(Math.max(now.getTime(), new Date(sortedTickets[sortedTickets.length - 1].sla.slaTarget).getTime()));
        const timeRange = latestTime.getTime() - earliestTime.getTime();

        // Draw timeline
        const timelineY = padding + chartHeight / 2;
        ctx.strokeStyle = '#bdc3c7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, timelineY);
        ctx.lineTo(padding + chartWidth, timelineY);
        ctx.stroke();

        // Draw current time indicator
        const nowX = padding + ((now.getTime() - earliestTime.getTime()) / timeRange) * chartWidth;
        ctx.strokeStyle = this.colors.danger;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(nowX, padding);
        ctx.lineTo(nowX, padding + chartHeight);
        ctx.stroke();

        // Draw "NOW" label
        ctx.fillStyle = this.colors.danger;
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('NOW', nowX, padding - 10);

        // Draw tickets
        sortedTickets.forEach((ticket, index) => {
            const targetTime = new Date(ticket.sla.slaTarget);
            const x = padding + ((targetTime.getTime() - earliestTime.getTime()) / timeRange) * chartWidth;
            const y = timelineY + (index % 2 === 0 ? -30 : 30);

            // Draw connection line
            ctx.strokeStyle = '#bdc3c7';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, timelineY);
            ctx.lineTo(x, y);
            ctx.stroke();

            // Draw ticket circle
            ctx.fillStyle = this.getSLAStatusColor(ticket.sla.status);
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, 2 * Math.PI);
            ctx.fill();

            // Draw ticket ID
            ctx.fillStyle = '#2c3e50';
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(ticket.id || 'N/A', x, y + (index % 2 === 0 ? -15 : 25));
        });
    }

    /**
     * Get color for SLA status
     * @param {string} status - SLA status
     * @returns {string} - Color code
     */
    getSLAStatusColor(status) {
        const statusColors = {
            'within': this.colors.success,
            'at-risk': this.colors.warning,
            'breached': this.colors.danger
        };
        return statusColors[status] || this.colors.secondary;
    }

    /**
     * Draw empty state message
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {HTMLCanvasElement} canvas - Canvas element
     * @param {string} message - Message to display
     */
    drawEmptyState(ctx, canvas, message) {
        ctx.fillStyle = '#bdc3c7';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(message, canvas.width / 2, canvas.height / 2);
    }

    /**
     * Animate chart drawing
     * @param {Function} drawFunction - Function to draw the chart
     * @param {number} duration - Animation duration in milliseconds
     */
    animateChart(drawFunction, duration = 1000) {
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function (ease-out)
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            
            drawFunction(easedProgress);
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        requestAnimationFrame(animate);
    }

    /**
     * Resize canvas for high DPI displays
     * @param {HTMLCanvasElement} canvas - Canvas element
     */
    setupHighDPICanvas(canvas) {
        const ctx = canvas.getContext('2d');
        const devicePixelRatio = window.devicePixelRatio || 1;
        const backingStoreRatio = ctx.webkitBackingStorePixelRatio ||
                                 ctx.mozBackingStorePixelRatio ||
                                 ctx.msBackingStorePixelRatio ||
                                 ctx.oBackingStorePixelRatio ||
                                 ctx.backingStorePixelRatio || 1;

        const ratio = devicePixelRatio / backingStoreRatio;

        if (devicePixelRatio !== backingStoreRatio) {
            const oldWidth = canvas.width;
            const oldHeight = canvas.height;

            canvas.width = oldWidth * ratio;
            canvas.height = oldHeight * ratio;

            canvas.style.width = oldWidth + 'px';
            canvas.style.height = oldHeight + 'px';

            ctx.scale(ratio, ratio);
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChartUtils;
} else {
    window.ChartUtils = ChartUtils;
}
