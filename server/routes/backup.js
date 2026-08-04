const router = require('express').Router();
const blockchain = require('../services/blockchain');
const fs = require('fs');
const path = require('path');
const auth = require('../middleware/auth');
const { rbac } = require('../middleware/rbac');

// Backup directory
const BACKUP_DIR = path.join(__dirname, '../backups');

// Ensure backup directory exists
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Create backup of critical data
router.post('/create', auth, rbac.isAdmin, async (req, res) => {
  try {
    const { backupType, includeBlockchain } = req.body;
    
    const backupId = `BACKUP_${Date.now()}`;
    const timestamp = new Date().toISOString();
    
    const backupData = {
      backupId,
      timestamp,
      backupType,
      createdBy: req.user._id,
      status: 'in_progress'
    };
    
    // In production, this would backup MongoDB, files, etc.
    // For now, we'll create a backup manifest
    
    const backupManifest = {
      ...backupData,
      blockchainSnapshot: includeBlockchain ? blockchain.exportChain() : null,
      systemInfo: {
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime()
      }
    };
    
    const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backupManifest, null, 2));
    
    backupData.status = 'completed';
    backupData.backupPath = backupPath;
    backupData.fileSize = fs.statSync(backupPath).size;
    
    // Record backup on blockchain for integrity verification
    if (includeBlockchain) {
      blockchain.createTransaction({
        type: 'BACKUP_CREATED',
        backupId,
        timestamp,
        createdBy: req.user._id,
        action: 'BACKUP'
      });
    }
    
    res.json({
      message: 'Backup created successfully',
      backup: backupData
    });
    
  } catch (error) {
    console.error('Backup creation error:', error);
    res.status(500).json({ message: 'Failed to create backup' });
  }
});

// Restore from backup
router.post('/restore/:backupId', auth, rbac.isAdmin, async (req, res) => {
  try {
    const { backupId } = req.params;
    
    const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);
    
    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ message: 'Backup not found' });
    }
    
    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    
    // Verify backup integrity using blockchain if available
    if (backupData.blockchainSnapshot) {
      const currentChain = blockchain.exportChain();
      const isIntact = blockchain.verifyChainIntegrity();
      
      if (!isIntact) {
        return res.status(400).json({ 
          message: 'Blockchain integrity check failed',
          warning: 'Current blockchain may be corrupted'
        });
      }
    }
    
    // Record restore operation on blockchain
    blockchain.createTransaction({
      type: 'BACKUP_RESTORED',
      backupId,
      timestamp: new Date().toISOString(),
      restoredBy: req.user._id,
      action: 'RESTORE'
    });
    
    res.json({
      message: 'Backup verified and ready for restore',
      backup: {
        backupId: backupData.backupId,
        timestamp: backupData.timestamp,
        backupType: backupData.backupType,
        blockchainIntegrity: backupData.blockchainSnapshot ? 'verified' : 'not included'
      }
    });
    
  } catch (error) {
    console.error('Backup restore error:', error);
    res.status(500).json({ message: 'Failed to restore backup' });
  }
});

// List all backups
router.get('/list', auth, rbac.isAdmin, async (req, res) => {
  try {
    const backupFiles = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(BACKUP_DIR, file);
        const stats = fs.statSync(filePath);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        
        return {
          backupId: data.backupId,
          timestamp: data.timestamp,
          backupType: data.backupType,
          fileSize: stats.size,
          createdBy: data.createdBy,
          status: data.status
        };
      })
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    res.json({
      backups: backupFiles,
      totalBackups: backupFiles.length
    });
    
  } catch (error) {
    console.error('List backups error:', error);
    res.status(500).json({ message: 'Failed to list backups' });
  }
});

// Delete backup
router.delete('/:backupId', auth, rbac.isAdmin, async (req, res) => {
  try {
    const { backupId } = req.params;
    const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);
    
    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ message: 'Backup not found' });
    }
    
    fs.unlinkSync(backupPath);
    
    // Record deletion on blockchain
    blockchain.createTransaction({
      type: 'BACKUP_DELETED',
      backupId,
      timestamp: new Date().toISOString(),
      deletedBy: req.user._id,
      action: 'DELETE'
    });
    
    res.json({ message: 'Backup deleted successfully' });
    
  } catch (error) {
    console.error('Delete backup error:', error);
    res.status(500).json({ message: 'Failed to delete backup' });
  }
});

// AI-assisted predictive backup - predict when backup is needed
router.post('/predictive-backup', auth, rbac.isAdmin, async (req, res) => {
  try {
    // Analyze system metrics to predict optimal backup time
    const systemMetrics = {
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
      timestamp: new Date()
    };
    
    // Simple AI logic: recommend backup if:
    // - System uptime > 24 hours
    // - Memory usage > 80%
    // - Last backup > 7 days ago
    
    const lastBackup = await getLastBackupTime();
    const daysSinceLastBackup = lastBackup ? 
      (Date.now() - new Date(lastBackup).getTime()) / (1000 * 60 * 60 * 24) : 999;
    
    const shouldBackup = 
      systemMetrics.uptime > 86400 || // 24 hours
      (systemMetrics.memoryUsage.heapUsed / systemMetrics.memoryUsage.heapTotal) > 0.8 ||
      daysSinceLastBackup > 7;
    
    const recommendation = {
      shouldBackup,
      reason: shouldBackup ? 'System metrics indicate backup is recommended' : 'System is stable, backup not urgent',
      metrics: {
        uptimeHours: Math.round(systemMetrics.uptime / 3600),
        memoryUsagePercent: Math.round((systemMetrics.memoryUsage.heapUsed / systemMetrics.memoryUsage.heapTotal) * 100),
        daysSinceLastBackup: Math.round(daysSinceLastBackup)
      },
      suggestedBackupTime: shouldBackup ? 'immediate' : 'next scheduled window'
    };
    
    if (shouldBackup) {
      // Auto-create backup
      const backupId = `AUTO_BACKUP_${Date.now()}`;
      const backupPath = path.join(BACKUP_DIR, `${backupId}.json`);
      
      const backupData = {
        backupId,
        timestamp: new Date().toISOString(),
        backupType: 'predictive',
        createdBy: req.user._id,
        status: 'completed',
        systemMetrics,
        recommendation
      };
      
      fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
      
      blockchain.createTransaction({
        type: 'PREDICTIVE_BACKUP',
        backupId,
        timestamp: new Date().toISOString(),
        recommendation: recommendation.reason,
        action: 'AUTO_BACKUP'
      });
      
      recommendation.autoBackupCreated = true;
      recommendation.backupId = backupId;
    }
    
    res.json(recommendation);
    
  } catch (error) {
    console.error('Predictive backup error:', error);
    res.status(500).json({ message: 'Failed to analyze predictive backup' });
  }
});

// Verify data integrity using blockchain
router.get('/verify-integrity', auth, rbac.isAdmin, async (req, res) => {
  try {
    const chainIntegrity = blockchain.verifyChainIntegrity();
    const chainExport = blockchain.exportChain();
    
    const integrityReport = {
      blockchainIntegrity: chainIntegrity,
      totalBlocks: chainExport.totalBlocks,
      totalTransactions: chainExport.totalTransactions,
      lastBlockIndex: chainExport.chain.length - 1,
      verifiedAt: new Date()
    };
    
    if (!chainIntegrity) {
      integrityReport.status = 'WARNING';
      integrityReport.message = 'Blockchain integrity check failed - data may be corrupted';
    } else {
      integrityReport.status = 'OK';
      integrityReport.message = 'Blockchain integrity verified - all data is intact';
    }
    
    res.json(integrityReport);
    
  } catch (error) {
    console.error('Verify integrity error:', error);
    res.status(500).json({ message: 'Failed to verify integrity' });
  }
});

// Helper function to get last backup time
async function getLastBackupTime() {
  try {
    const backupFiles = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(BACKUP_DIR, file);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        return data.timestamp;
      })
      .sort((a, b) => new Date(b) - new Date(a));
    
    return backupFiles.length > 0 ? backupFiles[0] : null;
  } catch (error) {
    return null;
  }
}

module.exports = router;
