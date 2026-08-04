const router = require('express').Router();
const User = require('../models/User');
const Student = require('../models/Student');
const auth = require('../middleware/auth');
const { rbac } = require('../middleware/rbac');

// In-memory notification storage (in production, use database)
const notifications = new Map();

// Generate notification ID
const generateNotificationId = () => `NOTIF_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Send notification to user
router.post('/send', auth, async (req, res) => {
  try {
    const { recipientId, recipientType, title, message, type, priority, actionUrl } = req.body;
    
    const notification = {
      id: generateNotificationId(),
      recipientId,
      recipientType, // 'student', 'faculty', 'admin', 'student_section', 'accounts'
      title,
      message,
      type, // 'info', 'success', 'warning', 'error', 'reminder'
      priority, // 'low', 'medium', 'high', 'urgent'
      actionUrl,
      createdAt: new Date(),
      read: false,
      createdBy: req.user._id
    };
    
    // Store notification
    if (!notifications.has(recipientId)) {
      notifications.set(recipientId, []);
    }
    notifications.get(recipientId).push(notification);
    
    // In production, send email/SMS/push notification here
    console.log(`📬 Notification sent to ${recipientType} ${recipientId}: ${title}`);
    
    res.json({
      message: 'Notification sent successfully',
      notificationId: notification.id
    });
    
  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({ message: 'Failed to send notification' });
  }
});

// Get notifications for current user
router.get('/my-notifications', auth, async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const userNotifications = notifications.get(userId) || [];
    
    // Sort by creation date (newest first)
    const sortedNotifications = userNotifications.sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
    
    res.json({
      notifications: sortedNotifications,
      unreadCount: sortedNotifications.filter(n => !n.read).length
    });
    
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ message: 'Failed to retrieve notifications' });
  }
});

// Mark notification as read
router.put('/:notificationId/read', auth, async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id.toString();
    
    const userNotifications = notifications.get(userId) || [];
    const notification = userNotifications.find(n => n.id === notificationId);
    
    if (notification) {
      notification.read = true;
      notification.readAt = new Date();
      
      res.json({ message: 'Notification marked as read' });
    } else {
      res.status(404).json({ message: 'Notification not found' });
    }
    
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ message: 'Failed to mark notification as read' });
  }
});

// Mark all notifications as read
router.put('/read-all', auth, async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const userNotifications = notifications.get(userId) || [];
    
    userNotifications.forEach(n => {
      n.read = true;
      n.readAt = new Date();
    });
    
    res.json({ message: 'All notifications marked as read' });
    
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ message: 'Failed to mark all notifications as read' });
  }
});

// Delete notification
router.delete('/:notificationId', auth, async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id.toString();
    
    const userNotifications = notifications.get(userId) || [];
    const index = userNotifications.findIndex(n => n.id === notificationId);
    
    if (index !== -1) {
      userNotifications.splice(index, 1);
      res.json({ message: 'Notification deleted' });
    } else {
      res.status(404).json({ message: 'Notification not found' });
    }
    
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ message: 'Failed to delete notification' });
  }
});

// Send bulk notification to multiple users
router.post('/bulk-send', auth, rbac.isAdmin, async (req, res) => {
  try {
    const { recipientIds, recipientType, title, message, type, priority, actionUrl } = req.body;
    
    const results = [];
    
    for (const recipientId of recipientIds) {
      const notification = {
        id: generateNotificationId(),
        recipientId,
        recipientType,
        title,
        message,
        type,
        priority,
        actionUrl,
        createdAt: new Date(),
        read: false,
        createdBy: req.user._id
      };
      
      if (!notifications.has(recipientId)) {
        notifications.set(recipientId, []);
      }
      notifications.get(recipientId).push(notification);
      
      results.push({ recipientId, notificationId: notification.id, success: true });
    }
    
    console.log(`📬 Bulk notification sent to ${recipientIds.length} ${recipientType}s`);
    
    res.json({
      message: 'Bulk notification sent successfully',
      results
    });
    
  } catch (error) {
    console.error('Bulk send notification error:', error);
    res.status(500).json({ message: 'Failed to send bulk notification' });
  }
});

// Send notification to all users of a specific role
router.post('/send-to-role', auth, rbac.isAdmin, async (req, res) => {
  try {
    const { role, title, message, type, priority, actionUrl } = req.body;
    
    const users = await User.find({ role });
    const results = [];
    
    for (const user of users) {
      const notification = {
        id: generateNotificationId(),
        recipientId: user._id.toString(),
        recipientType: role,
        title,
        message,
        type,
        priority,
        actionUrl,
        createdAt: new Date(),
        read: false,
        createdBy: req.user._id
      };
      
      if (!notifications.has(user._id.toString())) {
        notifications.set(user._id.toString(), []);
      }
      notifications.get(user._id.toString()).push(notification);
      
      results.push({ userId: user._id, notificationId: notification.id, success: true });
    }
    
    console.log(`📬 Notification sent to all ${users.length} ${role}s`);
    
    res.json({
      message: 'Notification sent to all users of role',
      role,
      count: results.length,
      results
    });
    
  } catch (error) {
    console.error('Send to role error:', error);
    res.status(500).json({ message: 'Failed to send notification to role' });
  }
});

// AI-powered smart scheduling - send reminder before due date
router.post('/schedule-reminder', auth, async (req, res) => {
  try {
    const { recipientId, recipientType, title, message, dueDate, reminderDaysBefore } = req.body;
    
    const reminderDate = new Date(dueDate);
    reminderDate.setDate(reminderDate.getDate() - reminderDaysBefore);
    
    const reminder = {
      id: generateNotificationId(),
      recipientId,
      recipientType,
      title: `Reminder: ${title}`,
      message,
      type: 'reminder',
      priority: 'medium',
      scheduledFor: reminderDate,
      createdAt: new Date(),
      read: false,
      createdBy: req.user._id,
      status: 'scheduled'
    };
    
    // Store scheduled reminder (in production, use a job scheduler like node-cron)
    if (!notifications.has(recipientId)) {
      notifications.set(recipientId, []);
    }
    notifications.get(recipientId).push(reminder);
    
    // Simulate scheduled reminder (in production, use proper job scheduler)
    setTimeout(() => {
      reminder.status = 'sent';
      reminder.sentAt = new Date();
      console.log(`📅 Scheduled reminder sent to ${recipientType} ${recipientId}`);
    }, Math.max(0, reminderDate - new Date()));
    
    res.json({
      message: 'Reminder scheduled successfully',
      reminderId: reminder.id,
      scheduledFor: reminderDate
    });
    
  } catch (error) {
    console.error('Schedule reminder error:', error);
    res.status(500).json({ message: 'Failed to schedule reminder' });
  }
});

// Get notification statistics (admin only)
router.get('/statistics', auth, rbac.isAdmin, async (req, res) => {
  try {
    let totalNotifications = 0;
    let unreadNotifications = 0;
    const notificationsByType = {};
    const notificationsByPriority = {};
    
    for (const [userId, userNotifs] of notifications.entries()) {
      totalNotifications += userNotifs.length;
      unreadNotifications += userNotifs.filter(n => !n.read).length;
      
      userNotifs.forEach(n => {
        notificationsByType[n.type] = (notificationsByType[n.type] || 0) + 1;
        notificationsByPriority[n.priority] = (notificationsByPriority[n.priority] || 0) + 1;
      });
    }
    
    res.json({
      totalNotifications,
      unreadNotifications,
      totalUsers: notifications.size,
      notificationsByType,
      notificationsByPriority
    });
    
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ message: 'Failed to retrieve statistics' });
  }
});

module.exports = router;
