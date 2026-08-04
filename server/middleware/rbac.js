// Role-Based Access Control Middleware

const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Access denied',
        requiredRoles: allowedRoles,
        userRole: req.user.role
      });
    }

    next();
  };
};

// Role-specific access control functions
const rbac = {
  // Admin - Full access to everything
  isAdmin: (req, res, next) => {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    next();
  },

  // Student - Can only access their own data
  isStudent: (req, res, next) => {
    if (req.user?.role !== 'student') {
      return res.status(403).json({ message: 'Student access required' });
    }
    next();
  },

  // Faculty - Can access their department data
  isFaculty: (req, res, next) => {
    if (req.user?.role !== 'faculty') {
      return res.status(403).json({ message: 'Faculty access required' });
    }
    next();
  },

  // Student Section - Can access admissions and documents
  isStudentSection: (req, res, next) => {
    if (req.user?.role !== 'student_section') {
      return res.status(403).json({ message: 'Student Section access required' });
    }
    next();
  },

  // Accounts - Can only access fee operations
  isAccounts: (req, res, next) => {
    if (req.user?.role !== 'accounts') {
      return res.status(403).json({ message: 'Accounts access required' });
    }
    next();
  },

  // Student data access - Students can only see their own data
  canAccessStudentData: (req, res, next) => {
    const { name } = req.params;
    
    // Admin can access all student data
    if (req.user?.role === 'admin') {
      return next();
    }

    // Student Section can access all student data
    if (req.user?.role === 'student_section') {
      return next();
    }

    // Faculty can access students from their department
    if (req.user?.role === 'faculty') {
      return next(); // Department filtering handled in route logic
    }

    // Students can only access their own data
    if (req.user?.role === 'student') {
      if (req.user.name !== name) {
        return res.status(403).json({ message: 'Access denied: Can only access your own data' });
      }
      return next();
    }

    // Accounts cannot access student data
    if (req.user?.role === 'accounts') {
      return res.status(403).json({ message: 'Accounts cannot access student data' });
    }

    return res.status(403).json({ message: 'Access denied' });
  },

  // Fee operations - Only Accounts and Admin
  canAccessFees: (req, res, next) => {
    if (req.user?.role === 'admin' || req.user?.role === 'accounts') {
      return next();
    }
    return res.status(403).json({ message: 'Only Accounts and Admin can access fee operations' });
  },

  // Student Section operations - Only Student Section and Admin
  canAccessStudentSection: (req, res, next) => {
    if (req.user?.role === 'admin' || req.user?.role === 'student_section') {
      return next();
    }
    return res.status(403).json({ message: 'Only Student Section and Admin can access these operations' });
  },

  // Faculty operations - Only Faculty and Admin
  canAccessFacultyOperations: (req, res, next) => {
    if (req.user?.role === 'admin' || req.user?.role === 'faculty') {
      return next();
    }
    return res.status(403).json({ message: 'Only Faculty and Admin can access these operations' });
  }
};

module.exports = { checkRole, rbac };
