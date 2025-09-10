# 🚀 Quick Start Guide for Teams

## 📋 **Immediate Actions (Next 30 Minutes)**

### **Step 1: Choose Your Deployment Method**

#### **Option A: AWS S3 (Recommended for AWS Teams)**
```bash
./deploy-production.sh --s3 your-team-sla-dashboard
```
- **Time**: 5 minutes
- **Cost**: ~$1/month
- **Access**: Public URL for your team

#### **Option B: Internal Server**
```bash
./deploy-production.sh --server user@yourserver.com:/var/www/html/sla-dashboard
```
- **Time**: 10 minutes
- **Cost**: Free (uses existing server)
- **Access**: Internal company URL

#### **Option C: Docker (For Container Teams)**
```bash
./deploy-production.sh --docker
```
- **Time**: 5 minutes
- **Access**: http://localhost:8080

### **Step 2: Get Your SIM Data**

1. **Go to SIM**: https://t.corp.amazon.com/issues/
2. **Use this query**:
   ```
   extensions.tt.status:(Assigned OR Researching OR "Work In Progress" OR Pending) AND extensions.tt.assignedGroup:"BXT-SupportToolsAutomation"
   ```
3. **Export to CSV**: Click "Export" → "CSV"
4. **Upload to Dashboard**: Click "Upload CSV" button

### **Step 3: Share with Team**

Send this message to your team:

---

**📊 NEW: SLA Tracking Dashboard is Live!**

**URL**: [Your deployment URL]

**What it does**:
- Shows real-time SLA status for all our tickets
- Identifies at-risk tickets (< 2hrs remaining)
- Tracks SLA compliance metrics

**How to use**:
1. Bookmark the URL above
2. Check it daily (especially during standups)
3. Focus on "At Risk" and "Breached" tickets first

**Data updates**: Upload fresh CSV from SIM weekly (or as needed)

---

## 📊 **Daily Team Workflow**

### **Morning Standup (5 minutes)**
1. **Display dashboard** on shared screen
2. **Review metrics**: Total tickets, SLA compliance %
3. **Focus on urgent**: At-risk and breached tickets
4. **Assign actions**: Who will handle urgent tickets

### **Individual Use**
- **Check before starting work**: See your assigned tickets' SLA status
- **Update ticket status**: Keep SIM updated as you work
- **Monitor throughout day**: Especially for SEV2/SEV2.5 tickets

### **Weekly Team Review**
- **Upload fresh data**: Export new CSV from SIM
- **Review trends**: Are we improving SLA compliance?
- **Adjust processes**: If seeing too many breaches

## 🎯 **SLA Rules (Customize as Needed)**

| Severity | SLA Time | Coverage | Example |
|----------|----------|----------|---------|
| **SEV2** | 4 hours | 24/7 | System outages |
| **SEV2.5** | 8 hours | Business hours | Critical but not 24/7 |
| **SEV3** | 24 hours | Business hours | Performance issues |
| **SEV4** | 72 hours | Business hours | Minor bugs |
| **SEV5** | 1 week | Business hours | Enhancements |

## 🔧 **Customization (Optional)**

### **Change SLA Rules**
Edit `src/sla-calculator.js`:
```javascript
getSLAHours(severity) {
    const slaHours = {
        'SEV2': 4,      // Change to your team's SLA
        'SEV2.5': 8,    // Customize as needed
        'SEV3': 24,     // Adjust for your team
        'SEV4': 72,
        'SEV5': 168
    };
    return slaHours[severity] || 24;
}
```

### **Change Team Name**
Edit `index.html`:
```html
<h1><i class="fas fa-chart-line"></i> [Your Team Name] SLA Dashboard</h1>
```

## 🚨 **Troubleshooting**

### **Dashboard won't load**
- Check URL is correct
- Try refreshing browser
- Check if server/service is running

### **CSV upload fails**
- Download template first (click "Template" button)
- Ensure your CSV matches the template format
- Check file size (max 10MB)

### **Wrong SLA calculations**
- Verify severity levels in your tickets
- Check if business hours settings match your team
- Ensure ticket creation dates are correct

## 📞 **Need Help?**

1. **Technical issues**: Check `TEAM_DEPLOYMENT_GUIDE.md`
2. **Feature requests**: Document in team backlog
3. **SLA questions**: Discuss with team lead

## 🎉 **Success Metrics**

Track these to measure success:
- **Team adoption**: % of team using dashboard daily
- **SLA improvement**: Reduction in breached tickets
- **Response time**: Faster identification of urgent tickets
- **Team awareness**: Better understanding of SLA status

---

## 📋 **30-Day Action Plan**

### **Week 1**: Setup & Training
- [ ] Deploy dashboard
- [ ] Train team on usage
- [ ] Establish daily check routine

### **Week 2**: Process Integration
- [ ] Include in daily standups
- [ ] Set up weekly CSV updates
- [ ] Monitor adoption

### **Week 3**: Optimization
- [ ] Adjust SLA rules if needed
- [ ] Gather team feedback
- [ ] Identify process improvements

### **Week 4**: Automation Planning
- [ ] Evaluate automation options
- [ ] Plan API integration (if desired)
- [ ] Document lessons learned

**Ready to start? Pick a deployment method above and get your dashboard running in the next 30 minutes!**
