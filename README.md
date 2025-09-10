# SLA Tracking Dashboard

A comprehensive SLA (Service Level Agreement) tracking dashboard designed to monitor ticket status and SLA compliance for the BXT-SupportToolsAutomation team.

## Features

- **Real-time SLA Monitoring**: Track tickets and their SLA status in real-time
- **Visual Dashboard**: Interactive charts and metrics showing SLA compliance
- **Filtering & Search**: Filter tickets by status, priority, and SLA status
- **Automated Calculations**: Business hours-aware SLA calculations
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Auto-refresh**: Automatically updates data every 5 minutes

## SLA Definitions

The dashboard now supports Amazon's standard severity-based SLA system:

| Severity | Description | Target Time | SLA Time | Coverage |
|----------|-------------|-------------|----------|----------|
| **SEV2** | Critical Issues | 4 hours | 24 hours | 24/7 |
| **SEV2.5** | Daytime Critical | 4 hours | 24 hours | Business Hours Only |
| **SEV3** | High Priority | - | 3 business days | Business Hours |
| **SEV4** | Medium Priority | - | 6 business days | Business Hours |
| **SEV5** | Low Priority | - | 20 business days | Business Hours |

**Business Hours**: Monday-Friday, 9:00 AM - 5:00 PM
## Quick Start

1. **Open the Dashboard**:
   ```bash
   # Navigate to the dashboard directory
   cd sla-dashboard
   
   # Open in browser
   open index.html
   ```

2. **For Development Server** (optional):
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # Using Node.js (if you have http-server installed)
   npx http-server
   
   # Then open http://localhost:8000
   ```

## Dashboard Components

### Metrics Cards
- **Total Active Tickets**: Current number of active tickets
- **Within SLA**: Tickets meeting SLA requirements
- **At Risk**: Tickets with less than 2 hours remaining
- **Breached SLA**: Tickets that have exceeded their SLA

### SLA Status Chart
Visual donut chart showing the distribution of tickets by SLA status with compliance percentage.

### Tickets Table
Detailed table showing:
- Ticket ID and title
- Current status
- Priority level
- Creation date
- SLA target date
- Time remaining
- SLA status

### Filtering Options
- Filter by ticket status (Assigned, Researching, Work In Progress, Pending)
- Filter by SLA status (Within SLA, At Risk, Breached)

## Configuration

The dashboard can be configured by modifying `config/sla-config.json`:

```json
{
  "slaDefinitions": {
    "Critical": { "hours": 2, "businessHours": false },
    "High": { "hours": 4, "businessHours": true },
    "Medium": { "hours": 8, "businessHours": true },
    "Low": { "hours": 24, "businessHours": false }
  },
  "businessHours": {
    "start": 9,
    "end": 17,
    "weekdays": [1, 2, 3, 4, 5]
  }
}
```

## Data Integration

### Current Implementation
The dashboard currently uses mock data for demonstration purposes. The mock data simulates realistic ticket scenarios with various priorities and statuses.

### SIM Integration (Production)
For production deployment, the dashboard is designed to integrate with the SIM (Service Issue Management) system:

**SIM Query URL**: 
```
https://t.corp.amazon.com/issues/?q=extensions.tt.status%3A%28Assigned%20OR%20Researching%20OR%20%22Work%20In%20Progress%22%20OR%20Pending%29%20AND%20extensions.tt.assignedGroup%3A%22BXT-SupportToolsAutomation%22
```

### Integration Steps for Production

1. **Authentication Setup**:
   - Ensure proper authentication with SIM API
   - Configure CORS settings if needed
   - Set up API keys or tokens

2. **Data Fetching**:
   - Replace mock data in `src/dashboard.js`
   - Implement proper error handling
   - Add retry logic for failed requests

3. **Real-time Updates**:
   - Configure WebSocket connections for real-time updates
   - Implement proper caching strategies
   - Add offline support

## File Structure

```
sla-dashboard/
├── index.html              # Main dashboard page
├── assets/
│   └── styles.css          # Dashboard styling
├── src/
│   ├── dashboard.js        # Main dashboard logic
│   ├── sla-calculator.js   # SLA calculation engine
│   └── chart-utils.js      # Chart rendering utilities
├── config/
│   └── sla-config.json     # Configuration settings
└── README.md               # This file
```

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Deployment

### Static Hosting
The dashboard is a static web application and can be deployed to any web server:

1. **Apache/Nginx**: Copy files to web root directory
2. **AWS S3**: Upload files and enable static website hosting
3. **GitHub Pages**: Push to repository and enable Pages
4. **Netlify/Vercel**: Connect repository for automatic deployment

### Docker Deployment
```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
EXPOSE 80
```

### Production Considerations

1. **Security**:
   - Implement proper authentication
   - Use HTTPS in production
   - Sanitize all data inputs

2. **Performance**:
   - Enable gzip compression
   - Implement caching headers
   - Optimize images and assets

3. **Monitoring**:
   - Add error tracking (e.g., Sentry)
   - Implement analytics
   - Set up uptime monitoring

## Customization

### Adding New Priority Levels
1. Update `slaDefinitions` in `config/sla-config.json`
2. Add corresponding CSS classes in `assets/styles.css`
3. Update priority mapping in `src/dashboard.js`

### Modifying SLA Calculations
Edit the `SLACalculator` class in `src/sla-calculator.js` to customize:
- Business hours logic
- SLA target calculations
- Time remaining calculations

### Styling Changes
Modify `assets/styles.css` to customize:
- Color schemes
- Layout and spacing
- Responsive breakpoints
- Animation effects

## Troubleshooting

### Common Issues

1. **Charts not displaying**:
   - Check browser console for JavaScript errors
   - Ensure all script files are loaded correctly
   - Verify canvas element exists

2. **Data not loading**:
   - Check network connectivity
   - Verify API endpoints are accessible
   - Check browser console for CORS errors

3. **Incorrect SLA calculations**:
   - Verify business hours configuration
   - Check timezone settings
   - Validate priority mappings

### Debug Mode
Add `?debug=true` to the URL to enable debug logging:
```
http://localhost:8000/index.html?debug=true
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Contact the BXT-SupportToolsAutomation team
- Check the troubleshooting section above

## Changelog

### Version 1.0.0
- Initial release
- Basic SLA tracking functionality
- Mock data integration
- Responsive dashboard design
- Real-time updates and filtering
