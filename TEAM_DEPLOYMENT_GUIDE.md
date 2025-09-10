# 🚀 Team Deployment Guide - SLA Tracking Dashboard

## Overview
This guide explains how to deploy and use the SLA Tracking Dashboard for your entire team, including production deployment options and team workflow recommendations.

## 🎯 Deployment Options for Teams

### **Option 1: Shared Internal Server (Recommended)**

**Best for**: Teams with access to internal web servers or cloud infrastructure

#### Steps:
1. **Copy dashboard files** to your web server:
   ```bash
   # Copy all files to web server directory
   scp -r sla-dashboard/ user@your-server:/var/www/html/sla-dashboard/
   ```

2. **Configure web server** (Apache/Nginx):
   ```nginx
   # Nginx configuration
   server {
       listen 80;
       server_name sla-dashboard.your-company.com;
       root /var/www/html/sla-dashboard;
       index index.html;
       
       location / {
           try_files $uri $uri/ =404;
       }
   }
   ```

3. **Access URL**: `http://sla-dashboard.your-company.com`

### **Option 2: AWS S3 Static Website**

**Best for**: Teams using AWS infrastructure

#### Steps:
1. **Create S3 bucket**:
   ```bash
   aws s3 mb s3://your-team-sla-dashboard
   ```

2. **Upload files**:
   ```bash
   aws s3 sync sla-dashboard/ s3://your-team-sla-dashboard/
   ```

3. **Enable static website hosting**:
   ```bash
   aws s3 website s3://your-team-sla-dashboard --index-document index.html
   ```

4. **Access URL**: `http://your-team-sla-dashboard.s3-website-region.amazonaws.com`

### **Option 3: GitHub Pages (Free)**

**Best for**: Teams using GitHub and wanting free hosting

#### Steps:
1. **Create GitHub repository**
2. **Push dashboard files** to repository
3. **Enable GitHub Pages** in repository settings
4. **Access URL**: `https://your-username.github.io/sla-dashboard`

### **Option 4: Docker Deployment**

**Best for**: Teams with containerized infrastructure

#### Dockerfile:
```dockerfile
FROM nginx:alpine
COPY sla-dashboard/ /usr/share/nginx/html/
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### Deploy:
```bash
# Build image
docker build -t sla-dashboard .

# Run container
docker run -d -p 8080:80 --name sla-dashboard sla-dashboard

# Access at http://localhost:8080
```

## 📊 Team Usage Workflows

### **Daily SLA Monitoring Workflow**

1. **Team Lead/Manager**:
   - Check dashboard first thing in the morning
   - Review "At Risk" and "Breached" tickets
   - Assign urgent tickets or escalate as needed

2. **Team Members**:
   - Check personal ticket assignments
   - Monitor SLA status of assigned tickets
   - Update ticket status as work progresses

3. **During Standups**:
   - Display dashboard on shared screen
   - Review SLA metrics as team
   - Discuss at-risk tickets and mitigation plans

### **Data Update Methods**

#### **Method 1: Manual CSV Upload (Immediate)**
1. Export tickets from SIM using this query:
   ```
   https://t.corp.amazon.com/issues/?q=extensions.tt.status%3A%28Assigned%20OR%20Researching%20OR%20%22Work%20In%20Progress%22%20OR%20Pending%29%20AND%20extensions.tt.assignedGroup%3A%22BXT-SupportToolsAutomation%22
   ```

2. **Export format required**:
   - Go to SIM query results
   - Click "Export" → "CSV"
   - Ensure columns: `IssueId`, `IssueUrl`, `Severity`, `ShortId`, `Title`, `Status`, `AssigneeIdentity`, `AssignedGroup`, `CreateDate`, `LastUpdatedDate`

3. **Upload to dashboard**:
   - Click "Upload CSV" button
   - Select exported file
   - Dashboard automatically updates

#### **Method 2: Automated Integration (Future)**
- Set up scheduled script to fetch SIM data
- Automatically update dashboard every 15-30 minutes
- Requires API integration development

## 🔧 Team Configuration

### **Customize SLA Rules for Your Team**

Edit `src/sla-calculator.js` to match your team's SLA requirements:

```javascript
getSLAHours(severity) {
    const slaHours = {
        'SEV2': 4,      // 4 hours for critical issues
        'SEV2.5': 8,    // 8 hours for high priority (business hours)
        'SEV3': 24,     // 24 hours for medium priority
        'SEV4': 72,     // 72 hours for low priority
        'SEV5': 168     // 1 week for enhancement requests
    };
    return slaHours[severity] || 24;
}
```

### **Team-Specific Branding**

Update `index.html` to customize for your team:

```html
<h1><i class="fas fa-chart-line"></i> [Your Team Name] SLA Dashboard</h1>
```

## 📱 Mobile Access

The dashboard is fully responsive and works on:
- **Desktop browsers**: Full functionality
- **Tablets**: Optimized layout
- **Mobile phones**: Condensed view with essential metrics

Team members can check SLA status on mobile devices during on-call rotations.

## 🔐 Security Considerations

### **Internal Network Deployment**
- Deploy behind corporate firewall
- Use VPN access for remote team members
- No additional authentication needed for internal use

### **Public Cloud Deployment**
- Implement basic authentication:
  ```nginx
  location / {
      auth_basic "SLA Dashboard";
      auth_basic_user_file /etc/nginx/.htpasswd;
  }
  ```
- Use HTTPS with SSL certificates
- Consider IP whitelisting for team members

## 📈 Team Metrics & Reporting

### **Weekly SLA Reports**
The dashboard provides data for weekly team reports:

1. **SLA Compliance Rate**: Percentage of tickets within SLA
2. **Average Resolution Time**: By severity level
3. **At-Risk Trends**: Identify patterns in near-breach tickets
4. **Team Performance**: Individual and collective metrics

### **Screenshot for Reports**
- Use browser screenshot tools
- Export chart data for presentations
- Share dashboard URL in team communications

## 🚨 Alerting & Notifications

### **Manual Monitoring**
- Designate team members to check dashboard regularly
- Set up rotation for SLA monitoring duties
- Use dashboard during on-call handoffs

### **Future Automation**
- Slack/Teams integration for SLA breach alerts
- Email notifications for at-risk tickets
- Mobile push notifications for critical SLAs

## 🛠 Maintenance & Updates

### **Regular Maintenance Tasks**

1. **Weekly**:
   - Update CSV data from SIM exports
   - Review and adjust SLA rules if needed
   - Check for any dashboard errors

2. **Monthly**:
   - Review team SLA performance trends
   - Update dashboard if team structure changes
   - Backup dashboard configuration

3. **Quarterly**:
   - Evaluate SLA targets and adjust if needed
   - Consider automation improvements
   - Gather team feedback for enhancements

### **Troubleshooting Common Issues**

1. **Dashboard not loading**:
   - Check web server status
   - Verify file permissions
   - Check browser console for errors

2. **CSV upload failing**:
   - Verify CSV format matches template
   - Check file size (max 10MB)
   - Ensure all required columns present

3. **Incorrect SLA calculations**:
   - Verify business hours configuration
   - Check timezone settings in browser
   - Validate severity level mappings

## 📞 Team Support

### **Getting Help**
1. **Technical Issues**: Check troubleshooting section
2. **Feature Requests**: Document in team backlog
3. **SLA Rule Changes**: Update configuration files
4. **Training**: Use mock data for team training sessions

### **Team Training Checklist**
- [ ] Show team how to access dashboard
- [ ] Demonstrate CSV upload process
- [ ] Explain SLA status meanings
- [ ] Review filtering and search features
- [ ] Practice using mobile interface
- [ ] Set up regular monitoring schedule

## 🎯 Success Metrics

Track these metrics to measure dashboard success:

1. **Team Adoption**: % of team members using dashboard regularly
2. **SLA Improvement**: Reduction in SLA breaches over time
3. **Response Time**: Faster identification of at-risk tickets
4. **Team Awareness**: Improved understanding of SLA status

## 📋 Quick Reference

### **Daily Checklist for Team Lead**
- [ ] Check total active tickets
- [ ] Review at-risk tickets (< 2hrs remaining)
- [ ] Identify any breached SLAs
- [ ] Assign or escalate urgent tickets
- [ ] Update team on SLA status

### **Key URLs**
- **Dashboard**: `[Your deployment URL]`
- **SIM Query**: `https://t.corp.amazon.com/issues/?q=extensions.tt.status%3A%28Assigned%20OR%20Researching%20OR%20%22Work%20In%20Progress%22%20OR%20Pending%29%20AND%20extensions.tt.assignedGroup%3A%22BXT-SupportToolsAutomation%22`
- **CSV Template**: Click "Template" button in dashboard

### **Emergency Contacts**
- **Dashboard Issues**: [Your IT support]
- **SLA Escalation**: [Your management chain]
- **SIM Access Issues**: [Your SIM admin]

---

## 🚀 Ready to Deploy?

Choose your deployment method above and follow the step-by-step instructions. The dashboard is designed to be production-ready and can be deployed in under 30 minutes for most teams.

**Need help?** Contact your team's technical lead or refer to the troubleshooting section above.
