import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/axios';
import Toast from '../common/Toast';

// Mapa de magnitudes y factores de conversión a la unidad base (Kg, Lt, Und)
const MAGNITUDES = {
  // Masa (Base: Kg)
  'Kg': { tipo: 'masa', factor: 1 },
  'gr': { tipo: 'masa', factor: 0.001 },
  'mg': { tipo: 'masa', factor: 0.000001 },
  
  // Volumen (Base: Lt)
  'Lt': { tipo: 'volumen', factor: 1 },
  'ml': { tipo: 'volumen', factor: 0.001 },
  
  // Unidades (Base: Und)
  'Und': { tipo: 'unidades', factor: 1 }
};

function FormularioInsumos({ negocioId, onInsumoAgregado, insumosExistentes, colorMarca }) {
  // Estados del formulario
  const [nombre, setNombre] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [minimo, setMinimo] = useState('');
  const [precio, setPrecio] = useState('');
  const [unidad, setUnidad] = useState('Kg');
  const [categoriaId, setCategoriaId] = useState('');
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [notificacion, setNotificacion] = useState(null);

  // Cargar categorías disponibles al montar el componente
  useEffect(() => {
    const cargarCategorias = async () => {
      try {
        const res = await api.get('categorias/');
        setCategorias(res.data);
      } catch (err) {
        console.error("Error al cargar categorías:", err);
      }
    };
    cargarCategorias();
  }, []);

  // Determinar si el insumo ya existe para activar el modo "Reposición"
  const existente = useMemo(() => {
    if (!nombre.trim() || !insumosExistentes) return null;
    return insumosExistentes.find(
      i => i.nombre.toLowerCase().trim() === nombre.toLowerCase().trim()
    );
  }, [nombre, insumosExistentes]);

  // Filtrar unidades permitidas según la magnitud del insumo detectado
  const opcionesUnidad = useMemo(() => {
    const todas = Object.keys(MAGNITUDES);
    if (!existente) return todas; // Si es nuevo, permite todas
    
    const magnitudOriginal = MAGNITUDES[existente.unidad_medida]?.tipo;
    return todas.filter(u => MAGNITUDES[u].tipo === magnitudOriginal);
  }, [existente]);

  // Sincronizar unidad: si detecta un insumo existente, ajusta la unidad a la compatible
  useEffect(() => {
    if (existente && !opcionesUnidad.includes(unidad)) {
      setUnidad(existente.unidad_medida);
    }
  }, [existente, opcionesUnidad, unidad]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!negocioId) return;
    setCargando(true);

    const infoUnidad = MAGNITUDES[unidad];
    const factor = infoUnidad.factor;
    const cantNum = parseFloat(cantidad) || 0;
    const precioNum = parseFloat(precio) || 0;

    // Cálculo del costo unitario basado en la unidad base (Kg, Lt o Und)
    const costoUnitarioBase = precioNum / (cantNum * factor);

    try {
      if (existente) {
        // PATCH: Reposición de stock sumando a la cantidad existente
        await api.patch(`insumos/${existente.id}/`, {
          precio_costo_actual: costoUnitarioBase,
          stock_actual: parseFloat(existente.stock_actual) + (cantNum * factor)
        });
        setNotificacion({ mensaje: `${existente.nombre} actualizado`, tipo: 'success' });
      } else {
        // POST: Creación de nuevo insumo
        await api.post('insumos/', {
          nombre: nombre.trim(),
          precio_costo_actual: costoUnitarioBase,
          unidad_medida: infoUnidad.tipo === 'masa' ? 'Kg' : (infoUnidad.tipo === 'volumen' ? 'Lt' : 'Und'),
          stock_actual: cantNum * factor,
          stock_minimo: parseFloat(minimo || 0),
          categoria: parseInt(categoriaId),
          negocio: negocioId
        });
        setNotificacion({ mensaje: "Insumo registrado exitosamente", tipo: 'success' });
      }

      // Limpiar campos y refrescar lista
      setNombre(''); setCantidad(''); setMinimo(''); setPrecio(''); setCategoriaId('');
      onInsumoAgregado();
    } catch (err) {
      setNotificacion({ mensaje: "Error al procesar la solicitud", tipo: 'error' });
    } finally {
      setCargando(false);
    }
  };

  // Estilos visuales basados en la referencia de diseño oscuro
  const inputStyles = "bg-transparent border-b border-zinc-700 p-2 text-xs outline-none focus:border-white transition-all text-white placeholder-zinc-800";
  const labelStyles = "text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-1";

  return (
    <div className="w-full bg-[#1A1C14] p-6 rounded-3xl border border-zinc-800 shadow-2xl mb-10 relative">
      {notificacion && (
        <Toast 
            mensaje={notificacion.mensaje} 
            tipo={notificacion.tipo} 
            colorMarca={colorMarca} 
            onClose={() => setNotificacion(null)} 
        />
      )}

      <div className="mb-4">
        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">
            {existente ? `REABASTECER: ${existente.nombre}` : 'NUEVO INSUMO / ENTRADA DE MERCANCÍA'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-row items-end gap-6">
        
        {/* Campo: Nombre del Insumo */}
        <div className="flex flex-col flex-1">
          <label className={labelStyles}>Nombre Insumo</label>
          <input 
            type="text" 
            value={nombre} 
            onChange={(e) => setNombre(e.target.value)} 
            className={inputStyles} 
            placeholder="Ej. Café, Leche..." 
            required 
          />
        </div>

        {/* Campo: Categoría (Solo visible si el insumo es nuevo) */}
        {!existente && (
          <div className="flex flex-col w-44">
            <label className={labelStyles}>Categoría</label>
            <select 
                value={categoriaId} 
                onChange={(e) => setCategoriaId(e.target.value)} 
                className={inputStyles} 
                required
            >
              <option value="">Seleccionar...</option>
              {categorias.map(cat => (
                <option key={cat.id} value={cat.id} className="bg-zinc-900">{cat.nombre}</option>
              ))}
            </select>
          </div>
        )}

        {/* Campo: Inversión Total */}
        <div className="flex flex-col w-32">
          <label className={labelStyles}>Inversión ($)</label>
          <input 
            type="number" 
            step="any"
            value={precio} 
            onChange={(e) => setPrecio(e.target.value)} 
            className={inputStyles} 
            placeholder="0.00" 
            required 
          />
        </div>

        {/* Campo: Cantidad a ingresar */}
        <div className="flex flex-col w-24">
          <label className={labelStyles}>Cantidad</label>
          <input 
            type="number" 
            step="any"
            value={cantidad} 
            onChange={(e) => setCantidad(e.target.value)} 
            className={inputStyles} 
            placeholder="0" 
            required 
          />
        </div>

        {/* Campo: Unidad de Medida (Filtrada por magnitud si ya existe) */}
        <div className="flex flex-col w-32">
          <label className={labelStyles}>Unidad</label>
          <select 
            value={unidad} 
            onChange={(e) => setUnidad(e.target.value)} 
            className={inputStyles}
          >
            {opcionesUnidad.map(u => (
                <option key={u} value={u} className="bg-zinc-900">{u}</option>
            ))}
          </select>
        </div>

        {/* Campo: Stock Mínimo (Solo visible si es nuevo) */}
        {!existente && (
          <div className="flex flex-col w-24">
            <label className={labelStyles}>Stock Mín.</label>
            <input 
                type="number" 
                value={minimo} 
                onChange={(e) => setMinimo(e.target.value)} 
                className={inputStyles} 
                placeholder="0" 
            />
          </div>
        )}

        {/* Botón de acción principal */}
        <button 
          type="submit" 
          disabled={cargando}
          className="h-11 px-10 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all active:scale-95 bg-[#4A542F] text-[#A3E635] hover:brightness-110 disabled:opacity-50"
          style={{ boxShadow: `0 10px 20px -10px #000000` }}
        >
          {cargando ? '...' : (existente ? 'Reabastecer' : 'Registrar')}
        </button>
      </form>
    </div>
  );
}

export default FormularioInsumos;