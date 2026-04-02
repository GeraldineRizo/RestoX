import React, { useState, useEffect, useCallback, useMemo } from "react";
import api from "../api/axios";
import { useAuth } from "../components/auth/useAuth";

// COMPONENTES
import Sidebar from "./common/Sidebar";
import SeccionAlmacen from "./inventario/SeccionAlmacen"; 
import SeccionMovimientos from "./SeccionMovimientos";
import PerfilNegocio from "./configuracion/PerfilNegocio";
import Parametrizacion from "./configuracion/Parametrizacion";

const Dashboard = () => {
    const { isSaaS, role } = useAuth();

    // ESTADOS CONCENTRADOS
    const [config, setConfig] = useState({
        negocio: null,
        modoOscuro: true,
        colorPrimario: "#A3E635",
        cargando: true,
        error: null
    });
    
    // 1. ESTADO PARA LA LISTA DE INSUMOS
    const [insumos, setInsumos] = useState([]);
    const [activeModule, setActiveModule] = useState('inventario');

    const themeStyles = useMemo(() => ({
        bg: config.modoOscuro ? 'bg-[#14160F] text-white' : 'bg-[#F4F4F1] text-zinc-900',
        border: config.modoOscuro ? 'border-zinc-800' : 'border-zinc-200',
        loaderBg: config.modoOscuro ? 'bg-[#14160F]' : 'bg-white'
    }), [config.modoOscuro]);

    // CARGA DE CONFIGURACIÓN
    const fetchConfiguracion = useCallback(async () => {
        try {
            setConfig(prev => ({ ...prev, cargando: true, error: null }));
            const { data } = await api.get('negocios/');
            
            if (data?.length > 0) {
                const n = data[0];
                setConfig({
                    negocio: n,
                    modoOscuro: n.modo_oscuro,
                    colorPrimario: n.color_primario || "#A3E635",
                    cargando: false,
                    error: null
                });
            } else {
                if (role !== 'Admin_SaaS') {
                    throw new Error("No se encontró ningún negocio registrado.");
                } else {
                    setConfig(prev => ({ ...prev, cargando: false, negocio: { nombre: "Global" } }));
                }
            }
        } catch (err) {
            setConfig(prev => ({ 
                ...prev, 
                cargando: false, 
                error: "Error de conexión con el servidor o base de datos vacía." 
            }));
        }
    }, [role]);

    // 2. FUNCIÓN PARA CARGAR INSUMOS (Crucial para la validación)
    const fetchInsumos = useCallback(async () => {
        try {
            const { data } = await api.get('insumos/');
            setInsumos(data);
            console.log("Insumos cargados en Dashboard:", data.length);
        } catch (err) {
            console.error("Error cargando insumos:", err);
        }
    }, []);

    useEffect(() => {
        fetchConfiguracion();
        fetchInsumos();
    }, [fetchConfiguracion, fetchInsumos]);

    const renderModule = () => {
        // 3. PASAR LAS PROPS A LOS HIJOS
        const props = { 
            negocio: config.negocio, 
            darkMode: config.modoOscuro, 
            colorMarca: config.colorPrimario,
            isSaaS: isSaaS,
            insumosExistentes: insumos, // <--- Esto es lo que faltaba
            onInsumoAgregado: fetchInsumos 
        };

        switch (activeModule) {
            case 'inventario': return <SeccionAlmacen {...props} />;
            case 'movimientos': return <SeccionMovimientos {...props} />;
            case 'ajustes': return (
                <div className="max-w-4xl mx-auto space-y-12 animate-in slide-in-from-bottom-4 duration-500">
                    <header className={`border-b pb-4 ${themeStyles.border}`}>
                        <h1 className="text-3xl font-black uppercase tracking-tighter">Ajustes</h1>
                    </header>
                    <PerfilNegocio {...props} onActualizar={fetchConfiguracion} />
                    <Parametrizacion {...props} onActualizarCategorias={fetchConfiguracion} />
                </div>
            );
            default: return <SeccionAlmacen {...props} />;
        }
    };

    if (config.error) return (
        <div className="h-screen flex flex-col items-center justify-center bg-[#14160F] text-white p-10">
            <div className="text-red-500 text-4xl mb-4 italic font-black">!</div>
            <h2 className="text-xl font-black uppercase mb-2">Error de Sistema</h2>
            <p className="text-zinc-500 text-sm mb-6">{config.error}</p>
            <button onClick={fetchConfiguracion} className="px-8 py-3 rounded-full font-black text-[10px] uppercase tracking-widest bg-white text-black transition-transform active:scale-95">
                Reintentar
            </button>
        </div>
    );

    if (config.cargando) return (
        <div className={`h-screen flex items-center justify-center ${themeStyles.loaderBg}`}>
            <div className="flex flex-col items-center gap-4">
                <div className="w-10 h-10 border-2 border-t-transparent border-zinc-500 rounded-full animate-spin" />
                <span className="font-black uppercase tracking-[0.4em] text-[9px] text-zinc-500 animate-pulse">Sincronizando RestoX...</span>
            </div>
        </div>
    );

    return (
        <div className={`flex min-h-screen ${themeStyles.bg} transition-colors duration-500`}>
            {isSaaS && (
                <div className="fixed top-0 left-0 w-full h-1 bg-purple-600 z-[100] shadow-[0_0_10px_#9333ea]" />
            )}

            <Sidebar 
                activeModule={activeModule} 
                setActiveModule={setActiveModule}
                negocio={config.negocio}
                isDarkMode={config.modoOscuro}
                colorPrimario={config.colorPrimario}
                isSaaS={isSaaS}
            />

            <main className="flex-1 p-4 lg:p-10 ml-20 lg:ml-64 overflow-y-auto h-screen scroll-smooth">
                {isSaaS && (
                    <div className="mb-6">
                        <span className="bg-purple-600/20 text-purple-400 text-[8px] font-black uppercase tracking-[0.3em] px-3 py-1 rounded-full border border-purple-600/30">
                            System Authority Access
                        </span>
                    </div>
                )}
                {renderModule()}
            </main>
        </div>
    );
};

export default Dashboard;