const router = require('express').Router();
const User = require('../models/User');
const enhancedSecurity = require('../services/enhancedSecurity');
const auth = require('../middleware/auth');

// Generate MFA secret for user
router.post('/setup', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Generate MFA secret
    const mfaData = enhancedSecurity.generateMFASecret(user._id.toString());
    
    // Store secret in user record (not verified yet)
    user.mfaSecret = mfaData.secret;
    user.mfaBackupCodes = mfaData.backupCodes;
    user.mfaEnabled = false;
    user.mfaVerified = false;
    await user.save();
    
    res.json({
      message: 'MFA setup initiated',
      qrCodeUrl: mfaData.qrCodeUrl,
      backupCodes: mfaData.backupCodes,
      requiresVerification: true
    });
    
  } catch (error) {
    console.error('MFA setup error:', error);
    res.status(500).json({ message: 'Failed to setup MFA' });
  }
});

// Verify MFA token during setup
router.post('/verify', auth, async (req, res) => {
  try {
    const { token } = req.body;
    
    const user = await User.findById(req.user._id);
    
    if (!user || !user.mfaSecret) {
      return res.status(400).json({ message: 'MFA not setup' });
    }
    
    // Verify token
    const isValid = enhancedSecurity.verifyMFAToken(token, user.mfaSecret);
    
    if (isValid) {
      user.mfaVerified = true;
      user.mfaEnabled = true;
      await user.save();
      
      res.json({
        message: 'MFA verified and enabled successfully',
        mfaEnabled: true
      });
    } else {
      res.status(400).json({ message: 'Invalid MFA token' });
    }
    
  } catch (error) {
    console.error('MFA verification error:', error);
    res.status(500).json({ message: 'Failed to verify MFA' });
  }
});

// Verify MFA token during login
router.post('/login-verify', async (req, res) => {
  try {
    const { userId, token, backupCode } = req.body;
    
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (!user.mfaEnabled) {
      return res.status(400).json({ message: 'MFA not enabled for this user' });
    }
    
    let isValid = false;
    
    // Try TOTP token first
    if (token) {
      isValid = enhancedSecurity.verifyMFAToken(token, user.mfaSecret);
    }
    
    // If TOTP fails, try backup code
    if (!isValid && backupCode) {
      isValid = enhancedSecurity.verifyBackupCode(backupCode, user.mfaBackupCodes);
      
      // Remove used backup code
      if (isValid) {
        user.mfaBackupCodes = user.mfaBackupCodes.filter(code => code !== backupCode.toUpperCase());
        await user.save();
      }
    }
    
    if (isValid) {
      res.json({
        message: 'MFA verification successful',
        verified: true
      });
    } else {
      res.status(400).json({ message: 'Invalid MFA token or backup code' });
    }
    
  } catch (error) {
    console.error('MFA login verification error:', error);
    res.status(500).json({ message: 'Failed to verify MFA' });
  }
});

// Disable MFA
router.post('/disable', auth, async (req, res) => {
  try {
    const { password } = req.body;
    
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify password before disabling MFA
    const bcrypt = require('bcryptjs');
    const validPassword = await bcrypt.compare(password, user.password);
    
    if (!validPassword) {
      return res.status(401).json({ message: 'Invalid password' });
    }
    
    // Disable MFA
    user.mfaEnabled = false;
    user.mfaSecret = null;
    user.mfaBackupCodes = [];
    user.mfaVerified = false;
    await user.save();
    
    res.json({
      message: 'MFA disabled successfully',
      mfaEnabled: false
    });
    
  } catch (error) {
    console.error('MFA disable error:', error);
    res.status(500).json({ message: 'Failed to disable MFA' });
  }
});

// Get MFA status
router.get('/status', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('mfaEnabled mfaVerified');
    
    res.json({
      mfaEnabled: user.mfaEnabled,
      mfaVerified: user.mfaVerified
    });
    
  } catch (error) {
    console.error('Get MFA status error:', error);
    res.status(500).json({ message: 'Failed to get MFA status' });
  }
});

// Regenerate backup codes
router.post('/regenerate-backup-codes', auth, async (req, res) => {
  try {
    const { password } = req.body;
    
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify password
    const bcrypt = require('bcryptjs');
    const validPassword = await bcrypt.compare(password, user.password);
    
    if (!validPassword) {
      return res.status(401).json({ message: 'Invalid password' });
    }
    
    // Generate new backup codes
    const newBackupCodes = enhancedSecurity.generateBackupCodes();
    user.mfaBackupCodes = newBackupCodes;
    await user.save();
    
    res.json({
      message: 'Backup codes regenerated successfully',
      backupCodes: newBackupCodes
    });
    
  } catch (error) {
    console.error('Regenerate backup codes error:', error);
    res.status(500).json({ message: 'Failed to regenerate backup codes' });
  }
});

module.exports = router;
