
const BASE_POR_UNIDAD = 6500;

const FACTORES_ZONA = {
  'bajos-ingresos': 0.85,
  'ingresos-medios': 1.0,
  'altos-ingresos': 1.25,
  'muy-altos-ingresos': 1.5,
  'country': 1.35
};

const FACTORES_UBICACION = {
  'caba': 1.05,
  'amba-sur': 0.95,
  'amba-norte': 1.05,
  'amba-oeste': 0.95,
  'interior': 0.9
};

const RECARGO_SERVICIO = {
  'ninguno': 0,
  'portero-electrico': 0.03,
  'ascensor': 0.08,
  'calefaccion': 0.07,
  'agua-caliente': 0.06
};

const RECARGO_AMENITY = {
  'ninguno': 0,
  'pileta': 0.12,
  'gimnasio': 0.06,
  'seguridad': 0.1,
  'sum': 0.05,
  'laundry': 0.04,
  'cocheras': 0.05
};

const RECARGO_EMPLEADOS = {
  '0': 0,
  '1': 0.1,
  '2': 0.18,
  '3': 0.25
};

const FACTORES_ANTIGUEDAD = {
  'moderno': 1.0,
  'intermedio': 1.05,
  'antiguo': 1.12,
  'muy-antiguo': 1.18
};

const RECARGO_MOROSIDAD = {
  'ninguno': 0,
  'medio': 0.08,
  'alto': 0.16
};

const RECARGO_ASAMBLEAS = {
  'ordinaria': 0,
  'frecuente': 0.08
};

const RECARGO_GESTION_EXTRA = {
  'normal': 0,
  'obras': 0.12
};

const NUMERO_WHATSAPP = "5491165708428";

let resumenCotizacion = null;

function obtenerValoresMarcados(nombreInput) {
  return Array.from(document.querySelectorAll(`input[name="${nombreInput}"]:checked`))
    .map((el) => ({
      valor: el.value,
      texto: el.parentElement.textContent.trim()
    }));
}

function obtenerTextoSeleccionado(selectEl, fallback = 'No especificado') {
  if (!selectEl || selectEl.tagName !== 'SELECT' || selectEl.selectedIndex < 0) {
    return fallback;
  }
  return selectEl.options[selectEl.selectedIndex].text;
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-cotizar');
  const resultadoBox = document.getElementById('resultado-cotizacion');
  const montoEl = document.getElementById('monto-final');
  const btnWs = document.getElementById('btn-envio-ws');

  const sincronizarExclusivos = (nombreInput, valorExclusivo) => {
    const checkboxes = document.querySelectorAll(`input[name="${nombreInput}"]`);
    checkboxes.forEach((chk) => {
      chk.addEventListener('change', () => {
        if (chk.value === valorExclusivo && chk.checked) {
          checkboxes.forEach((otro) => {
            if (otro !== chk) otro.checked = false;
          });
        } else if (chk.value !== valorExclusivo && chk.checked) {
          const exclusivo = document.querySelector(`input[name="${nombreInput}"][value="${valorExclusivo}"]`);
          if (exclusivo) exclusivo.checked = false;
        }
      });
    });
  };

  sincronizarExclusivos('servicios', 'ninguno');
  sincronizarExclusivos('amenities', 'ninguno');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const unidades = parseInt(document.getElementById('unidades').value, 10) || 0;
      if (unidades <= 0) return;

      const zonaSelect = document.getElementById('zona');
      const ubicacionEl = document.getElementById('ubicacion');
      const empleadosSelect = document.getElementById('empleados');
      const antiguedadSelect = document.getElementById('antiguedad');
      const morosidadSelect = document.getElementById('morosidad');
      const juiciosExpensasSelect = document.getElementById('juicios-expensas');
      const juiciosContraSelect = document.getElementById('juicios-contra');
      const asambleasSelect = document.getElementById('asambleas');
      const gestionExtraSelect = document.getElementById('gestion-extra');

      const serviciosMarcados = obtenerValoresMarcados('servicios');
      const amenitiesMarcados = obtenerValoresMarcados('amenities');

      let recargoAdicional = 0;

      serviciosMarcados.forEach((item) => {
        recargoAdicional += RECARGO_SERVICIO[item.valor] || 0;
      });

      amenitiesMarcados.forEach((item) => {
        recargoAdicional += RECARGO_AMENITY[item.valor] || 0;
      });

      recargoAdicional += RECARGO_EMPLEADOS[empleadosSelect.value] || 0;
      recargoAdicional += RECARGO_MOROSIDAD[morosidadSelect.value] || 0;
      recargoAdicional += RECARGO_ASAMBLEAS[asambleasSelect.value] || 0;
      recargoAdicional += RECARGO_GESTION_EXTRA[gestionExtraSelect.value] || 0;

      if (juiciosExpensasSelect.value === 'si') recargoAdicional += 0.07;
      if (juiciosContraSelect.value === 'si') recargoAdicional += 0.1;

      const factorZona = FACTORES_ZONA[zonaSelect.value] || 1.0;
      const factorUbicacion = (ubicacionEl && ubicacionEl.tagName === 'SELECT')
        ? (FACTORES_UBICACION[ubicacionEl.value] || 1.05)
        : 1.05;
      const factorAntiguedad = FACTORES_ANTIGUEDAD[antiguedadSelect.value] || 1.0;

      const subtotal = unidades * BASE_POR_UNIDAD * factorZona * factorUbicacion * factorAntiguedad;
      const totalEstimado = Math.round((subtotal * (1 + recargoAdicional)) / 100) * 100;

      const ubicacionTexto = (ubicacionEl && ubicacionEl.tagName === 'SELECT')
        ? obtenerTextoSeleccionado(ubicacionEl, 'Ciudad de Buenos Aires')
        : ((ubicacionEl && ubicacionEl.value) ? ubicacionEl.value : 'Ciudad de Buenos Aires');

      resumenCotizacion = {
        unidades,
        zona: obtenerTextoSeleccionado(zonaSelect),
        ubicacion: ubicacionTexto,
        servicios: serviciosMarcados.length ? serviciosMarcados.map((s) => s.texto).join(', ') : 'No especificado',
        amenities: amenitiesMarcados.length ? amenitiesMarcados.map((a) => a.texto).join(', ') : 'No especificado',
        empleados: obtenerTextoSeleccionado(empleadosSelect, 'Ninguno'),
        antiguedad: obtenerTextoSeleccionado(antiguedadSelect),
        morosidad: obtenerTextoSeleccionado(morosidadSelect),
        juiciosExpensas: obtenerTextoSeleccionado(juiciosExpensasSelect, 'No'),
        juiciosContra: obtenerTextoSeleccionado(juiciosContraSelect, 'No'),
        asambleas: obtenerTextoSeleccionado(asambleasSelect),
        gestionExtra: obtenerTextoSeleccionado(gestionExtraSelect),
        total: totalEstimado
      };

      montoEl.textContent = `$${totalEstimado.toLocaleString('es-AR')}`;
      resultadoBox.style.display = 'block';
      resultadoBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  if (btnWs) {
    btnWs.addEventListener('click', () => {
      if (!resumenCotizacion) {
        alert("Primero completá los datos y presioná 'Calcular Pauta Estimativa'.");
        return;
      }

      const mensaje = [
        "Hola María Laura, te escribo desde tu web para consultar por la administración de un consorcio:",
        "",
        "🏢 *Características Básicas*",
        `• Unidades funcionales: ${resumenCotizacion.unidades}`,
        `• Zona: ${resumenCotizacion.zona}`,
        `• Ubicación: ${resumenCotizacion.ubicacion}`,
        `• Servicios: ${resumenCotizacion.servicios}`,
        `• Amenities: ${resumenCotizacion.amenities}`,
        `• Empleados fijos: ${resumenCotizacion.empleados}`,
        "",
        "🏗️ *Estado del Edificio*",
        `• Antigüedad: ${resumenCotizacion.antiguedad}`,
        `• Morosidad: ${resumenCotizacion.morosidad}`,
        `• Juicios por expensas: ${resumenCotizacion.juiciosExpensas}`,
        `• Juicios / Deudas / Obras: ${resumenCotizacion.juiciosContra}`,
        "",
        "📋 *Particularidades*",
        `• Asambleas: ${resumenCotizacion.asambleas}`,
        `• Gestión adicional: ${resumenCotizacion.gestionExtra}`,
        "",
        `💰 *Pauta estimativa calculada:* $${resumenCotizacion.total.toLocaleString('es-AR')}`
      ].join("\n");

      const url = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
      window.open(url, '_blank');
    });
  }
});