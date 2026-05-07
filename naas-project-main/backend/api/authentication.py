from rest_framework.authentication import TokenAuthentication
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework import status
from functools import wraps


class BearerTokenAuthentication(TokenAuthentication):
    """Custom authentication that accepts Bearer tokens instead of Token"""
    keyword = 'Bearer'


# ==================== ROLE-BASED PERMISSIONS ====================

class HasRole(permissions.BasePermission):
    """Permission class to check if user has specific role(s)"""
    required_roles = []
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        if not self.required_roles:
            return True
        
        user_role = getattr(request.user, 'role', None)
        return user_role in self.required_roles


class IsEngineering(HasRole):
    required_roles = ['Engineering']


class IsVendor(HasRole):
    required_roles = ['Vendor']


class IsDeveloper(HasRole):
    required_roles = ['Developer']


class IsManagement(HasRole):
    required_roles = ['Management']


class IsFinance(HasRole):
    required_roles = ['Finance']


class IsOperations(HasRole):
    required_roles = ['Operations']


class IsAdminOrManagement(HasRole):
    required_roles = ['Management', 'Developer']
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        # Allow admins/superusers
        if request.user.is_staff or request.user.is_superuser:
            return True
        return super().has_permission(request, view)


# ==================== ROLE-BASED DECORATORS ====================

def require_role(*allowed_roles):
    """Decorator to restrict endpoint access based on user role"""
    def decorator(view_func):
        @wraps(view_func)
        def wrapper(request, *args, **kwargs):
            if not request.user or not request.user.is_authenticated:
                return Response(
                    {'detail': 'Authentication required'},
                    status=status.HTTP_401_UNAUTHORIZED
                )
            
            # Allow staff/superuser
            if request.user.is_staff or request.user.is_superuser:
                return view_func(request, *args, **kwargs)
            
            user_role = getattr(request.user, 'role', None)
            if user_role not in allowed_roles:
                return Response(
                    {'detail': f'Access denied. Required role(s): {", ".join(allowed_roles)}'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            return view_func(request, *args, **kwargs)
        return wrapper
    return decorator

