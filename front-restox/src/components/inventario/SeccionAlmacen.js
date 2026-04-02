import React, { useState, useEffect } from "react";
import api from "../../api/axios";

import FormularioInsumos from "./FormularioInsumos";
import Buscador from "../common/Buscador";
import TarjetaInsumo from "../common/TarjetaInsumo";

const SeccionAlmacen = ({ negocio, darkMode, colorMarca }) => {
    const [insumos, setInsumos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null);

    const fetchDatosAlmacen = async () => {
        if (!negocio?.id) return;
        try {
            const [resIns, resCat] = await Promise.all([
                api.get(`insumos/?negocio=${negocio.id}`),
                api.get(`categorias/`)
            ]);
            setInsumos(resIns.data || []);
            setCategorias(resCat.data || []);
        } catch (err) {
            console.error("Error cargando almacén:", err);
        }
    };

    useEffect(() => {
        fetchDatosAlmacen();
    }, [negocio]);

    const insumosFiltrados = insumos.filter(i => {
        const matchNombre = i.nombre.toLowerCase().includes(busqueda.toLowerCase());
        const matchCat = categoriaSeleccionada ? i.categoria === categoriaSeleccionada : true;
        return matchNombre && matchCat;
    });

    return (
        <div className="w-full space-y-8 animate-in fade-in duration-700">
            {/* Formulario Estilo Barra Horizontal */}
            <FormularioInsumos 
                negocioId={negocio?.id} 
                onInsumoAgregado={fetchDatosAlmacen}
                insumosExistentes={insumos}
                darkMode={darkMode}
                colorMarca={colorMarca}
            />

            <Buscador 
                busqueda={busqueda} 
                setBusqueda={setBusqueda}
                categorias={categorias}
                categoriaSeleccionada={categoriaSeleccionada}
                setCategoriaSeleccionada={setCategoriaSeleccionada}
                darkMode={darkMode}
                totalResultados={insumosFiltrados.length}
                colorMarca={colorMarca}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {insumosFiltrados.map(insumo => (
                    <TarjetaInsumo 
                        key={insumo.id} 
                        item={insumo} 
                        darkMode={darkMode} 
                        colorPrincipal={colorMarca} 
                    />
                ))}
            </div>
        </div>
    );
};

export default SeccionAlmacen;