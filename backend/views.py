from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import (
    Negocio, Usuario, CategoriaInsumo, Insumo, 
    HistorialPrecio, MovimientoInventario, ProductoMenu, 
    Receta, SesionCaja, MovimientoCaja
)
from .serializers import (
    CustomTokenObtainPairSerializer, 
    NegocioSerializer, UsuarioSerializer, CategoriaInsumoSerializer, 
    InsumoSerializer, HistorialPrecioSerializer, MovimientoInventarioSerializer, 
    ProductoMenuSerializer, RecetaSerializer, SesionCajaSerializer, 
    MovimientoCajaSerializer
)

# ==========================================
# 0. VISTA DE AUTENTICACIÓN (LOGIN)
# ==========================================
class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Endpoint de login que devuelve el token con el payload
    personalizado (rol, negocio_id, etc.)
    """
    serializer_class = CustomTokenObtainPairSerializer

# ==========================================
# MIXIN DE AISLAMIENTO SAAS (SOPORTE SUPERADMIN)
# ==========================================
class TenantAwareViewSet(viewsets.ModelViewSet):
    """
    Mixin para asegurar que cada ViewSet solo devuelva datos
    pertenecientes al negocio del usuario autenticado,
    a menos que sea Administrador del Sistema.
    """
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        # LÓGICA DE PODER TOTAL:
        # Si el rol es Administrador del Sistema, se salta el filtro y devuelve TODO.
        if hasattr(user, 'rol') and user.rol == 'Admin_SaaS':
            return self.queryset.all()
        
        # FILTRO ESTÁNDAR:
        # Los demás usuarios solo ven lo que pertenece a su negocio.
        return self.queryset.filter(negocio=user.negocio)

    def perform_create(self, serializer):
        # Al crear, siempre vinculamos el registro al negocio del usuario actual.
        serializer.save(negocio=self.request.user.negocio)

# ==========================================
# 1. VISTAS DEL SISTEMA
# ==========================================

class NegocioViewSet(viewsets.ModelViewSet):
    """
    Control de acceso para Negocios: Admin_SaaS ve todos, otros solo el suyo.
    """
    queryset = Negocio.objects.all()
    serializer_class = NegocioSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if hasattr(user, 'rol') and user.rol == 'Admin_SaaS':
            return Negocio.objects.all()
        return Negocio.objects.filter(id=user.negocio_id)

class UsuarioViewSet(viewsets.ModelViewSet):
    """
    Control de acceso para Usuarios.
    """
    queryset = Usuario.objects.all()
    serializer_class = UsuarioSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if hasattr(user, 'rol') and user.rol == 'Admin_SaaS':
            return Usuario.objects.all()
        return Usuario.objects.filter(negocio=user.negocio)

class CategoriaInsumoViewSet(TenantAwareViewSet):
    queryset = CategoriaInsumo.objects.all()
    serializer_class = CategoriaInsumoSerializer

class InsumoViewSet(TenantAwareViewSet):
    queryset = Insumo.objects.all()
    serializer_class = InsumoSerializer

    def perform_create(self, serializer):
        # Mantenemos tu lógica original de crear historial al crear insumo
        insumo = serializer.save(negocio=self.request.user.negocio)
        HistorialPrecio.objects.create(
            insumo=insumo,
            negocio=self.request.user.negocio,
            precio_compra=insumo.precio_costo_actual
        )

class HistorialPrecioViewSet(TenantAwareViewSet):
    queryset = HistorialPrecio.objects.all()
    serializer_class = HistorialPrecioSerializer

class MovimientoInventarioViewSet(TenantAwareViewSet):
    queryset = MovimientoInventario.objects.all()
    serializer_class = MovimientoInventarioSerializer

    def perform_create(self, serializer):
        # Registramos quién hizo el movimiento físicamente
        serializer.save(
            usuario=self.request.user,
            negocio=self.request.user.negocio
        )

class ProductoMenuViewSet(TenantAwareViewSet):
    queryset = ProductoMenu.objects.all()
    serializer_class = ProductoMenuSerializer

class RecetaViewSet(TenantAwareViewSet):
    queryset = Receta.objects.all()
    serializer_class = RecetaSerializer

class SesionCajaViewSet(TenantAwareViewSet):
    queryset = SesionCaja.objects.all()
    serializer_class = SesionCajaSerializer

    def perform_create(self, serializer):
        serializer.save(
            usuario=self.request.user,
            negocio=self.request.user.negocio
        )

class MovimientoCajaViewSet(TenantAwareViewSet):
    """
    Ahora usa TenantAwareViewSet para que el Admin_SaaS 
    pueda auditar todos los movimientos de caja.
    """
    queryset = MovimientoCaja.objects.all()
    serializer_class = MovimientoCajaSerializer