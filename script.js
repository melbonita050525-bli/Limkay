document.addEventListener("DOMContentLoaded", () => {
    // Referencias de elementos del DOM
    const btnCalcular = document.getElementById("btnCalcular");
    const btnLimpiar = document.getElementById("btnLimpiar");
    const btnImprimir = document.getElementById("btnImprimir");
    const form = document.getElementById("finiquitoForm");
    
    const resultsCard = document.getElementById("resultsCard");
    const emptyState = document.getElementById("emptyState");
    const resultsContent = document.getElementById("resultsContent");

    // Eventos de control
    btnCalcular.addEventListener("click", procesarCalculo);
    btnLimpiar.addEventListener("click", limpiarFormulario);
    btnImprimir.addEventListener("click", () => window.print());

    function procesarCalculo() {
        if (validarFormulario()) {
            calcularFiniquito();
        }
    }

    function validarFormulario() {
        let esValido = true;
        
        // Inputs
        const nombre = document.getElementById("nombre");
        const fIngreso = document.getElementById("fechaIngreso");
        const fSalida = document.getElementById("fechaSalida");
        const salario = document.getElementById("salarioMensual");
        const vacPendientes = document.getElementById("vacacionesPendientes");

        // Limpiar errores previos
        document.querySelectorAll(".error-message").forEach(e => e.style.display = "none");
        document.querySelectorAll("input").forEach(i => i.classList.remove("invalid"));

        // Validar Nombre
        if (!nombre.value.trim()) {
            mostrarError("nombre");
            esValido = false;
        }

        // Validar Fechas
        const dateIngreso = new Date(fIngreso.value);
        const dateSalida = new Date(fSalida.value);

        if (!fIngreso.value) {
            mostrarError("fechaIngreso");
            esValido = false;
        }
        if (!fSalida.value) {
            mostrarError("fechaSalida");
            esValido = false;
        }
        if (fIngreso.value && fSalida.value && dateSalida <= dateIngreso) {
            mostrarError("fechaSalida", "La fecha de salida debe ser posterior a la de ingreso.");
            esValido = false;
        }

        // Validar Salario
        if (!salario.value || parseFloat(salario.value) <= 0) {
            mostrarError("salarioMensual");
            esValido = false;
        }

        // Validar Vacaciones Pendientes
        if (vacPendientes.value && parseInt(vacPendientes.value) < 0) {
            mostrarError("vacacionesPendientes");
            esValido = false;
        }

        return esValido;
    }

    function mostrarError(idCampo, mensajePersonalizado = null) {
        const campo = document.getElementById(idCampo);
        const errorDiv = document.getElementById(`error-${idCampo}`);
        campo.classList.add("invalid");
        if (mensajePersonalizado) {
            errorDiv.innerText = mensajePersonalizado;
        }
        errorDiv.style.display = "block";
    }

    function calcularFiniquito() {
        // Obtención de variables limpias
        const nombre = document.getElementById("nombre").value.trim();
        const fIngreso = new Date(document.getElementById("fechaIngreso").value + "T00:00:00");
        const fSalida = new Date(document.getElementById("fechaSalida").value + "T00:00:00");
        const salarioMensual = parseFloat(document.getElementById("salarioMensual").value);
        const diasPendientes = parseInt(document.getElementById("vacacionesPendientes").value) || 0;

        // 1. Cálculo de Tiempos y Antigüedad
        const msPorDia = 24 * 60 * 60 * 1000;
        const totalDiasTrabajados = Math.round((fSalida - fIngreso) / msPorDia) + 1;

        // Calcular desglose exacto de años, meses y días laborados
        let aniosAntiguedad = fSalida.getFullYear() - fIngreso.getFullYear();
        let mesesAntiguedad = fSalida.getMonth() - fIngreso.getMonth();
        let diasAntiguedad = fSalida.getDate() - fIngreso.getDate() + 1;

        if (diasAntiguedad < 0) {
            mesesAntiguedad--;
            // Tomar los días del mes anterior
            const copiaFecha = new Date(fSalida.getFullYear(), fSalida.getMonth(), 0);
            diasAntiguedad += copiaFecha.getDate();
        }
        if (mesesAntiguedad < 0) {
            aniosAntiguedad--;
            mesesAntiguedad += 12;
        }

        // 2. Salario Diario
        const salarioDiario = salarioMensual / 30;

        // 3. Determinar derecho de Vacaciones según Tabla LFT de Antigüedad cumplida
        let diasVacacionesDerecho = 12; // Base inicial de ley de 1 mes a 1 año
        if (aniosAntiguedad === 1) diasVacacionesDerecho = 14;
        else if (aniosAntiguedad === 2) diasVacacionesDerecho = 16;
        else if (aniosAntiguedad === 3) diasVacacionesDerecho = 18;
        else if (aniosAntiguedad === 4) diasVacacionesDerecho = 20;
        else if (aniosAntiguedad >= 5 && aniosAntiguedad <= 9) diasVacacionesDerecho = 22;
        else if (aniosAntiguedad >= 10) diasVacacionesDerecho = 24;

        // Calcular días acumulados desde el último aniversario para el año en curso
        let ultimoAniversario = new Date(fSalida.getFullYear(), fIngreso.getMonth(), fIngreso.getDate());
        if (ultimoAniversario > fSalida) {
            ultimoAniversario.setFullYear(ultimoAniversario.getFullYear() - 1);
        }
        const diasAnioCorriente = Math.round((fSalida - ultimoAniversario) / msPorDia) + 1;

        // 4. LÓGICA DE VACACIONES
        let montoVacaciones = 0;
        let diasVacacionesProporcionales = 0;
        let htmlProcVacaciones = "";

        if (totalDiasTrabajados < 365) {
            // Trabajador menor a un año
            diasVacacionesProporcionales = (12 / 365) * totalDiasTrabajados;
            montoVacaciones = diasVacacionesProporcionales * salarioDiario;
            htmlProcVacaciones = `
                <strong>Fórmula Menor 1 año:</strong> (12 Base ÷ 365 días) × Días Trabajados × Salario Diario <br>
                <strong>Sustitución:</strong> (12 ÷ 365) × ${totalDiasTrabajados} × $${salarioDiario.toFixed(2)} <br>
                <div>= ${diasVacacionesProporcionales.toFixed(4)} días prop. × $${salarioDiario.toFixed(2)} = $${montoVacaciones.toFixed(2)}</div>
            `;
        } else {
            // Trabajador de un año o más
            diasVacacionesProporcionales = (diasVacacionesDerecho / 365) * diasAnioCorriente;
            montoVacaciones = diasVacacionesProporcionales * salarioDiario;
            htmlProcVacaciones = `
                <strong>Fórmula Mayor 1 año:</strong> (Días Derecho Tabla [${diasVacacionesDerecho}] ÷ 365) × Días del Periodo Actual [${diasAnioCorriente}] × Salario Diario <br>
                <strong>Sustitución:</strong> (${diasVacacionesDerecho} ÷ 365) × ${diasAnioCorriente} × $${salarioDiario.toFixed(2)} <br>
                <div>= ${diasVacacionesProporcionales.toFixed(4)} días prop. × $${salarioDiario.toFixed(2)} = $${montoVacaciones.toFixed(2)}</div>
            `;
        }

        // Vacaciones pendientes (Si aplica)
        let montoVacacionesPendientes = 0;
        const blockVacPendientes = document.getElementById("blockVacacionesPendientes");
        if (diasPendientes > 0) {
            montoVacacionesPendientes = diasPendientes * salarioDiario;
            document.getElementById("procVacacionesPendientes").innerHTML = `
                <strong>Fórmula:</strong> Días Introducidos × Salario Diario <br>
                <strong>Sustitución:</strong> ${diasPendientes} días × $${salarioDiario.toFixed(2)}
                <div>= $${montoVacacionesPendientes.toFixed(2)}</div>
            `;
            document.getElementById("valVacacionesPendientes").innerText = formatMoneda(montoVacacionesPendientes);
            blockVacPendientes.style.display = "block";
        } else {
            blockVacPendientes.style.display = "none";
        }

        // 5. REGLA ESPECIAL PRIMA VACACIONAL
        let montoPrimaVacacional = 0;
        let htmlProcPrima = "";

        if (totalDiasTrabajados < 365) {
            // REGLA CRÍTICA PRIORITARIA: Menor a 1 año = Base fija de 12 días completos
            montoPrimaVacacional = salarioDiario * 12 * 0.25;
            htmlProcPrima = `
                <strong>REGLA ESPECIAL (&lt; 1 año):</strong> Salario Diario × 12 Días Fijos Base × 25% Prima <br>
                <strong>Sustitución:</strong> $${salarioDiario.toFixed(2)} × 12 × 0.25
                <div>= $${montoPrimaVacacional.toFixed(2)}</div>
            `;
        } else {
            // Mayor o igual a 1 año: Se calcula usando la parte proporcional devengada del año en curso
            montoPrimaVacacional = diasVacacionesProporcionales * salarioDiario * 0.25;
            htmlProcPrima = `
                <strong>Fórmula:</strong> Salario Diario × Días Proporcionales [${diasVacacionesProporcionales.toFixed(4)}] × 25% <br>
                <strong>Sustitución:</strong> $${salarioDiario.toFixed(2)} × ${diasVacacionesProporcionales.toFixed(4)} × 0.25
                <div>= $${montoPrimaVacacional.toFixed(2)}</div>
            `;
        }

        // Prima sobre vacaciones pendientes si existen
        let montoPrimaPendiente = 0;
        if (diasPendientes > 0) {
            montoPrimaPendiente = montoVacacionesPendientes * 0.25;
            montoPrimaVacacional += montoPrimaPendiente;
            htmlProcPrima += `
                <br><strong>Adición de Pendientes:</strong> $${montoVacacionesPendientes.toFixed(2)} (Monto Pendiente) × 25% = +$${montoPrimaPendiente.toFixed(2)}
            `;
        }

        // 6. AGUINALDO PROPORCIONAL
        let montoAguinaldo = 0;
        let htmlProcAguinaldo = "";
        
        // Buscar días del año en curso laborados
        const inicioAnioCurso = new Date(fSalida.getFullYear(), 0, 1);
        const fechaInicioCalculoAguinaldo = fIngreso > inicioAnioCurso ? fIngreso : inicioAnioCurso;
        const diasTrabajadosParaAguinaldo = Math.round((fSalida - fechaInicioCalculoAguinaldo) / msPorDia) + 1;

        if (totalDiasTrabajados >= 365 && diasTrabajadosParaAguinaldo >= 365) {
            montoAguinaldo = salarioDiario * 15;
            htmlProcAguinaldo = `
                <strong>Fórmula Año Completo:</strong> Salario Diario × 15 Días Legales <br>
                <strong>Sustitución:</strong> $${salarioDiario.toFixed(2)} × 15
                <div>= $${montoAguinaldo.toFixed(2)}</div>
            `;
        } else {
            montoAguinaldo = ((15 / 365) * diasTrabajadosParaAguinaldo) * salarioDiario;
            htmlProcAguinaldo = `
                <strong>Fórmula Proporcional:</strong> ((15 Días Base ÷ 365) × Días del Año en Curso [${diasTrabajadosParaAguinaldo}]) × Salario Diario <br>
                <strong>Sustitución:</strong> ((15 ÷ 365) × ${diasTrabajadosParaAguinaldo}) × $${salarioDiario.toFixed(2)}
                <div>= $${montoAguinaldo.toFixed(2)}</div>
            `;
        }

        // 7. GRAN TOTAL FINIQUITO
        const totalFiniquito = montoVacaciones + montoVacacionesPendientes + montoPrimaVacacional + montoAguinaldo;

        // --- RENDERIZAR RESULTADOS EN PANTALLA ---
        document.getElementById("outNombre").innerText = nombre;
        document.getElementById("outAntiguedadText").innerText = `${aniosAntiguedad} años, ${mesesAntiguedad} meses, ${diasAntiguedad} días`;
        document.getElementById("outDiasTrabajados").innerText = totalDiasTrabajados;
        document.getElementById("outSalarioDiario").innerText = formatMoneda(salarioDiario);
        
        // Inserta valores numéricos limpios
        document.getElementById("valVacaciones").innerText = formatMoneda(montoVacaciones);
        document.getElementById("valPrimaVacacional").innerText = formatMoneda(montoPrimaVacacional);
        document.getElementById("valAguinaldo").innerText = formatMoneda(montoAguinaldo);
        document.getElementById("valTotalFiniquito").innerText = `${formatMoneda(totalFiniquito)} MXN`;

        // Inserta procedimientos matemáticos legibles
        document.getElementById("procVacaciones").innerHTML = htmlProcVacaciones;
        document.getElementById("procPrimaVacacional").innerHTML = htmlProcPrima;
        document.getElementById("procAguinaldo").innerHTML = htmlProcAguinaldo;

        // Badge Distintivo Limkay
        const badge = document.getElementById("badgeAntiguedad");
        badge.innerText = totalDiasTrabajados < 365 ? "Ingreso Menor a un Año" : `Antigüedad: +${aniosAntiguedad} Año(s)`;

        // Cambiar estados de visibilidad de las tarjetas
        emptyState.style.display = "none";
        resultsContent.style.display = "block";
        btnImprimir.disabled = false;

        // Scroll suave automático para móviles
        if (window.innerWidth <= 850) {
            resultsCard.scrollIntoView({ behavior: "smooth" });
        }
    }

    function formatMoneda(cantidad) {
        return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(cantidad);
    }

    function limpiarFormulario() {
        form.reset();
        document.querySelectorAll(".error-message").forEach(e => e.style.display = "none");
        document.querySelectorAll("input").forEach(i => i.classList.remove("invalid"));
        
        emptyState.style.display = "block";
        resultsContent.style.display = "none";
        btnImprimir.disabled = true;
    }
});
