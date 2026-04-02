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

    const [config, setConfig] = useState({
        negocio: null,
        modoOscuro: true,
        colorPrimario: "#A3E635",
        cargando: true,
        error: null
    });

    const [activeModule, setActiveModule] = useState('inventario');

    const themeStyles = useMemo(() => ({
        bg: config.modoOscuro ? 'bg-[#14160F] text-white' : 'bg-[#F4F4F1] text-zinc-900',
        border: config.modoOscuro ? 'border-zinc-800' : 'border-zinc-200',
        loaderBg: config.modoOscuro ? 'bg-[#14160F]' : 'bg-white'
    }), [config.modoOscuro]);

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
            setConfig(prev => ({ ...prev, cargando: false, error: "Error de conexión." }));
        }
    }, [role]);

    useEffect(() => {
        fetchConfiguracion();
    }, [fetchConfiguracion]);

    const renderModule = () => {
        const props = {
            negocio: config.negocio,
            darkMode: config.modoOscuro,
            colorMarca: config.colorPrimario,
            isSaaS: isSaaS
        };

        switch (activeModule) {
            case 'inventario': return <SeccionAlmacen {...props} />;
            case 'movimientos': return <SeccionMovimientos {...props} />;
            case 'ajustes': return (
                <div className="w-full space-y-12 animate-in slide-in-from-bottom-4 duration-500">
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

    if (config.cargando) return (
        <div className={`h-screen flex items-center justify-center ${themeStyles.loaderBg}`}>
            <div className="w-10 h-10 border-2 border-t-transparent border-zinc-500 rounded-full animate-spin" />
        </div>
    );

    return (
        <div className={`flex min-h-screen ${themeStyles.bg}`}>            {/* Mantengo tu Sidebar exactamente como lo tienes */}
            <Sidebar
                activeModule={activeModule}
                setActiveModule={setActiveModule}
                negocio={config.negocio}
                isDarkMode={config.modoOscuro}
                colorPrimario={config.colorPrimario}
                isSaaS={isSaaS}
            />

            {/* Ajuste de margen para eliminar el espacio azul y usar todo el ancho */}
            <main className="flex-1 p-10 overflow-y-auto">                <div className="w-full max-w-[1800px] mx-auto">

                {/* Header con estilo de la imagen: Valor de Bodega a la derecha */}
                <div className="flex justify-between items-start mb-10">
                    <div>
                        <h1 className="text-4xl font-black uppercase tracking-tighter">Inventario</h1>
                        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.3em]">Arvi / Control Panel</p>
                    </div>

                    <div className="bg-[#1C1F15] border border-zinc-800 p-4 rounded-2xl text-right">
                        <p className="text-[8px] font-black text-zinc-500 uppercase mb-1">Valor de Bodega</p>
                        <p className="text-3xl font-black text-[#4ade80]">$610</p>
                    </div>
                </div>

                {renderModule()}
            </div>
            </main>
        </div>
    );
};

export default Dashboard;