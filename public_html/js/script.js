  let clienteActivoActual = 1;

let fechaSeleccionada = "";
let totalCalculado = false;

// ✅ SOLO bloquear si NO estás en login
if (!window.location.pathname.includes("index.html")) {
  if (localStorage.getItem("login") !== "true") {
    window.location.href = "index.html";
  }
}

// Asegurar que el elemento exista antes de asignarle texto
document.addEventListener("DOMContentLoaded", () => {
    const bienve = document.getElementById("bienvenida");
    if (bienve) bienve.innerText = "👋 Bienvenido al sistema";

   if (document.getElementById("totalClientes")) {
  mostrarListaClientes();
  actualizarContadoresDashboard();
}
});

document.addEventListener("DOMContentLoaded", () => {

  let usuario = document.getElementById("usuario");
  let password = document.getElementById("password");
  let mensaje = document.getElementById("error");

  if (usuario) usuario.value = "";
  if (password) password.value = "";
  if (mensaje) mensaje.innerText = "";

});

function cerrarSesion() {

  // ✅ limpiar almacenamiento (por si usas algo después)
  localStorage.clear();
  sessionStorage.clear();

  // ✅ redirigir al login
  window.location.href = "index.html"; // o login.html según tu proyecto

}

// ================= BASE DE DATOS =================
let clientes = JSON.parse(localStorage.getItem("clientes")) || [];
let pacientes = JSON.parse(localStorage.getItem("pacientes")) || [];



// ================= MENÚ =================
function toggleMenu(header) {


  if (typeof actualizarContadores === "function") {
    actualizarContadores();
  }

  const item = header.parentElement;
  const submenu = item.querySelector(".submenu");

  const yaActivo = item.classList.contains("activo");

  // 🔴 si ya está abierto → cerrar
  if (yaActivo) {
    item.classList.remove("activo");
    submenu.classList.remove("mostrar");

    cerrarTodosLosPaneles();

    return;
  }

  // ✅ cerrar otros menús primero
  document.querySelectorAll(".menu-item").forEach(i => {
    i.classList.remove("activo");
    let sub = i.querySelector(".submenu");
    if (sub) sub.classList.remove("mostrar");
  });

  // ✅ abrir el actual
  item.classList.add("activo");
  submenu.classList.add("mostrar");

}


// ====== VARIABLES GLOBALES DE CONTROL PARA EL ACCESO ======
let intentosRestantes = 3;
let estaBloqueado = false;

function entrar() {
    if (estaBloqueado) return;

    let usuarioInput = document.getElementById("usuario").value.trim();
    let passwordInput = document.getElementById("password").value.trim();
    
    // Elementos de texto de tu index.html
    let mensajeError = document.getElementById("error");
    let txtIntentos = document.getElementById("intentos");
    let txtBloqueo = document.getElementById("bloqueo");

    // Limpiamos mensajes previos antes de evaluar
    mensajeError.innerText = "";
    txtBloqueo.innerText = "";

    if (!usuarioInput || !passwordInput) {
        mensajeError.style.color = "#e74c3c";
        mensajeError.innerText = "⚠️ Por favor, llena todos los campos.";
        return;
    }

    fetch("http://localhost:3000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario: usuarioInput, password: passwordInput })
    })
    .then(res => res.json())
    .then(data => {
        if (data.ok) {
            // Éxito: Notificación en verde
            mensajeError.style.color = "#2ecc71"; 
            mensajeError.innerText = "✅ " + data.mensaje;

            // Restablecer el contador por si acaso
            intentosRestantes = 3;
            txtIntentos.innerText = `Intentos disponibles: ${intentosRestantes}`;

            localStorage.setItem("login", "true");

            // Espera 1.5 segundos para que lean la notificación antes de redireccionar
            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1500);

        } else {
            intentosRestantes--;
            mensajeError.style.color = "#e74c3c"; // Texto en rojo

            if (intentosRestantes > 0) {
                // Notificar intento fallido usando tus etiquetas
                mensajeError.innerText = `❌ ${data.mensaje}`;
                txtIntentos.innerText = `Intentos disponibles: ${intentosRestantes}`;
            } else {
                // Bloqueo total al tercer fallo
                estaBloqueado = true;
                let tiempo = 60;
                
                txtIntentos.innerText = `Intentos disponibles: 0`;
                mensajeError.innerText = "❌ Has agotado tus intentos disponibles.";
                txtBloqueo.innerText = `🚨 Acceso bloqueado. Intenta de nuevo en ${tiempo}s`;

                let reloj = setInterval(() => {
                    tiempo--;
                    if (tiempo <= 0) {
                        clearInterval(reloj);
                        estaBloqueado = false;
                        intentosRestantes = 3;
                        
                        // Limpiar y resetear la interfaz de usuario
                        txtIntentos.innerText = `Intentos disponibles: ${intentosRestantes}`;
                        mensajeError.innerText = "";
                        txtBloqueo.innerText = "Sistema listo. Intenta de nuevo.";
                        txtBloqueo.style.color = "#7f8c8d";
                    } else {
                        txtBloqueo.innerText = `🚨 Acceso bloqueado. Intenta de nuevo en ${tiempo}s`;
                    }
                }, 1000);
            }
        }
    })
    .catch(err => {
        console.error(err);
        mensajeError.style.color = "#e74c3c";
        mensajeError.innerText = "❌ No hay conexión con el servidor.";
    });
}


// ================= SECCIONES =================
function mostrarSeccion(seccion) {

    cerrarTodosLosPaneles();

    let panel = document.getElementById(seccion);
    if (panel) {
        panel.classList.remove("oculto");
    }

    // ✅ cargar datos según sección
    if (seccion === "veterinarios") {
        cargarVeterinarios();
    }

    if (seccion === 'pagos') {
        cargarVeterinariosEnSelect(); // ✅ Esto llenará el menú al abrir la sección
    }

    if (seccion === 'consultas') {
        // Primero aseguramos que los datos de las consultas existan
        fetch("http://localhost:3000/citas") // Ajusta a tu endpoint real
        .then(res => res.json())
        .then(data => {
            window.consultas = data; // Guardamos en variable global
            iniciarCalendarioCompleto(); // Pintamos los 3 calendarios
        });
    }

    if (seccion === "consultaVeterinario") {
  
      // limpiar input
      document.querySelector('input[placeholder="ID o Nombre del veterinario"]').value = "";

      // limpiar resultado
      let resultado = document.getElementById("resultadoVeterinario");
      if (resultado) {
        resultado.innerHTML = "";
      }
    }

}



// ================= CERRAR PANELES =================
function cerrarTodosLosPaneles() {
    // Oculta los paneles principales
    document.querySelectorAll(".panel").forEach(panel => {
        panel.classList.add("oculto");
    });

    // Oculta las subsecciones de los CRUDs
    document.querySelectorAll(".seccion").forEach(sec => {
        sec.classList.add("oculto");
    });

    // 🔥 Limpia todos los campos automáticamente al cambiar de apartado
    limpiarTodosLosFormularios();
}

// ================= PANEL CLIENTES =================
function toggleListaClientes() {
    cerrarTodosLosPaneles();
    const panel = document.getElementById("panelClientes");
    panel.classList.remove("oculto");
    mostrarListaClientes();
}

// ================= PANEL PACIENTES =================
function toggleListaPacientes() {
    cerrarTodosLosPaneles();
    const panel = document.getElementById("panelPacientes");
    panel.classList.remove("oculto");
    mostrarListaPacientes();
}

// ================= PANEL CONSULTAS =================
function toggleConsultas() {
  cerrarTodosLosPaneles();

  const panel = document.getElementById("panelConsultas");
  panel.classList.remove("oculto");

  // ✅ SOLO calendario
  iniciarCalendarioCompleto();
}

// ================= PANEL CITAS =================
function mostrarPanelCitas() {
  cerrarTodosLosPaneles();

  document.getElementById("panelCitas").classList.remove("oculto");

  cargarTablasCitas();
}


// ✅ FUNCION PARA GUARDAR EL CLIENTE
function altaCliente() {
    // 1. Obtener los valores directamente de tus cajitas del HTML
    const nombre = document.getElementById("nombre").value.trim();
    const telefono = document.getElementById("telefono").value.trim();
    const direccion = document.getElementById("direccion").value.trim();

    // 2. Validación en el frontend antes de enviar (Quitamos correo porque no existe en la BD)
    if (!nombre || !telefono || !direccion) {
        alert("⚠️ El nombre, teléfono y dirección son campos obligatorios.");
        return;
    }

    // 3. Crear el objeto con las llaves que pide tu server.js
    const cliente = {
        nombreCliente: nombre,
        telefonoCliente: telefono,
        direccionCliente: direccion
    };

    // 4. Enviar los datos a tu ruta corregida (/cliente) en singular
    fetch("http://localhost:3000/cliente", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(cliente)
    })
    // ... (Todo lo anterior de tu fetch se queda igual hasta aquí)
.then(res => res.text())
.then(data => {
    alert(data); // Muestra el mensaje del servidor

    // Si el servidor responde que se registró correctamente, limpiamos las cajitas
    if (data.includes("correctamente") || data.includes("✅")) {
        document.getElementById("nombre").value = "";
        document.getElementById("telefono").value = "";
        document.getElementById("direccion").value = "";
        
        // 🔥 AQUÍ SE LLAMA CORRECTAMENTE EN TIEMPO REAL 🔥
        // Si la función existe, la ejecutamos inmediatamente para cambiar el número sin recargar
 if (typeof actualizarContadoresDashboard === "function") {
            setTimeout(() => {
                actualizarContadoresDashboard();
            }, 100);
        }
    }
}) // <- Cierra el .then
.catch(err => {
    console.error("Error al registrar cliente:", err);
    alert("❌ Error de conexión con el servidor.");
}); // <- Cierra el .catch y el fetch

} // 👈 ¡REVISA ESTA LLAVE! Esta es la que cierra toda la función "function altaCliente() {"


// ✅ FUNCION PARA ACTUALIZAR EL CARD DE CLIENTES
// ✅ FUNCION PARA ACTUALIZAR EL CARD DE CLIENTES Y MASCOTAS
function actualizarContadoresDashboard() {

    // // CLIENTES
    let cardTotalClientes = document.getElementById("totalClientes");
    if (cardTotalClientes) {
        fetch("http://localhost:3000/clientes/count")
            .then(res => res.json())
            .then(data => {
                console.log("-> Respuesta exacta del servidor para COUNT:", data);
                
                if (Array.isArray(data)) {
                    cardTotalClientes.innerText = data.length; 
                } else {
                    cardTotalClientes.innerText = data.count || 0; 
                }
            })
            .catch(err => console.error("Error al obtener contador de clientes:", err));
    }

    // // MASCOTAS
    let cardTotalMascotas = document.getElementById("totalMascotas");
    if (cardTotalMascotas) {
        fetch("http://localhost:3000/mascotas/count")
            .then(res => res.json())
            .then(data => {
                console.log("-> Respuesta del servidor para MASCOTAS:", data);
                
                if (Array.isArray(data)) {
                    cardTotalMascotas.innerText = data.length;
                } else {
                    cardTotalMascotas.innerText = data.count || data.total || 0;
                }
            })
            .catch(err => console.error("Error al obtener contador de mascotas:", err));
    }

} // 👈 ESTA LLAVE CIERRA TODA LA FUNCIÓN PRINCIPAL (Línea 375)

// Asegurar que el contador cargue en cuanto entres al Dashboard
document.addEventListener("DOMContentLoaded", () => {
  actualizarContadoresDashboard();
});




// ================= LISTA CLIENTES =================
function mostrarListaClientes() {

  fetch("http://localhost:3000/cliente")
    .then(res => res.json())
    .then(data => {

      let tabla = document.getElementById("listaClientes");
      if (!tabla) return;
      tabla.innerHTML = "";

      if (data.length === 0) {
        tabla.innerHTML = "<tr><td colspan='4'>No hay clientes</td></tr>";
        return;
      }

      data.forEach(c => {
        tabla.innerHTML += `
          <tr>
            <td>${c.idCliente}</td>
            <td>${c.nombre}</td>
            <td>${c.telefono}</td>
            <td>${c.direccion}</td>
          </tr>
        `;
      });

    });

}

// ================= LISTA PACIENTES =================
function mostrarListaPacientes() {
 fetch("http://localhost:3000/pacientes")
  .then(res => res.json())
  .then(data => {

    let tabla = document.getElementById("listaPacientes");
    if (!tabla) return;
    tabla.innerHTML = "";

    if (data.length === 0) {
      tabla.innerHTML = "<tr><td colspan='7'>No hay pacientes</td></tr>";
      return;
    }

    data.forEach(p => {
      tabla.innerHTML += `
      <tr>
        <td>${p.idMascota}</td>
        <td>${p.idCliente}</td>
        <td>${p.nombre}</td>
        <td>${p.especie}</td>
        <td>${p.raza}</td>
        <td>${p.edad_valor} ${p.edad_tipo}</td>
        <td>${p.peso} kg</td>
      </tr>
      `;
    });

  });
}

// ================= FILTRAR CLIENTES =================
function filtrarClientes() {

  let valor = document.querySelector("#panelClientes input").value;

  // ✅ Si está vacío → recarga todo
  if (valor.trim() === "") {
    mostrarListaClientes();
    return;
  }

  fetch("http://localhost:3000/clientes/buscar/" + valor)
    .then(res => res.json())
    .then(data => {

      let tabla = document.getElementById("listaClientes");
      if (!tabla) return;
      tabla.innerHTML = "";

      if (data.length === 0) {
        tabla.innerHTML = "<tr><td colspan='4'>No encontrado</td></tr>";
        return;
      }

      data.forEach(c => {
        tabla.innerHTML += `
          <tr>
            <td>${c.idCliente}</td>
            <td>${c.nombre}</td>
            <td>${c.telefono}</td>
            <td>${c.direccion}</td>
          </tr>
        `;
      });

    });

}

// ================= FILTRAR PACIENTES =================
function filtrarPacientes() {
 let valor = document.querySelector("#panelPacientes input").value;

 // ✅ Si está vacío → recarga todo
 if (valor.trim() === "") {
  mostrarListaPacientes();
  return;
 }

 fetch("http://localhost:3000/pacientes")
  .then(res => res.json())
  .then(data => {

    let tabla = document.getElementById("listaPacientes");
    if (!tabla) return;
    tabla.innerHTML = "";

    let filtrados = data.filter(p =>
      p.idMascota.toString().includes(valor) ||
      p.nombre.toLowerCase().includes(valor.toLowerCase())
    );

    if (filtrados.length === 0) {
      tabla.innerHTML = "<tr><td colspan='7'>No encontrado</td></tr>";
      return;
    }

    filtrados.forEach(p => {
      tabla.innerHTML += `
      <tr>
        <td>${p.idMascota}</td>
        <td>${p.idCliente}</td>
        <td>${p.nombre}</td>
        <td>${p.especie}</td>
        <td>${p.raza}</td>
        <td>${p.edad_valor} ${p.edad_tipo}</td>
        <td>${p.peso} kg</td>
      </tr>
      `;
    });

  });
}


// ================= REACTIVAR CLIENTE =================s
function reactivarCliente(id) {

  if (!confirm("¿Reactivar cliente?")) return;

  fetch("http://localhost:3000/cliente/reactivar/" + id, {
    method: "PUT"
  })
  .then(res => res.text())
  .then(msg => {
    alert(msg);

    // ✅ refrescar datos
    consultarCliente();
  });

}

// ================= REACTIVAR MASCOTA =================
function reactivarMascota(id) {

  if (!confirm("¿Reactivar mascota?")) return;

  fetch("http://localhost:3000/mascota/reactivar/" + id, {
    method: "PUT"
  })
  .then(res => res.text())
  .then(msg => {
    alert(msg);

    // ✅ refrescar datos
    mostrarMascotasInactivas();
  });

}


// ================= CONSULTAR CLIENTE =================
function consultarCliente() {

  let valor = document.getElementById("buscarCliente").value;

  fetch("http://localhost:3000/cliente/buscar/" + valor)
    .then(res => res.json())
    .then(data => {

      let resultado = document.getElementById("resultadoCliente");

      if (data.length === 0) {
        resultado.innerHTML = "❌ No encontrado";
        return;
      }

      clienteActivoActual = data[0].activo;
      resultado.innerHTML = data.map(c => `
        <p>
          <b>ID:</b> ${c.idCliente}<br>
          <b>Nombre:</b> ${c.nombre}<br>
          <b>Tel:</b> ${c.telefono}<br>
          <b>Dirección:</b> ${c.direccion}
          <b>Estado:</b> ${c.activo == 1 ? "✅ Activo" : "❌ Inactivo"}<br>
        </p>
        
 ${c.activo == 0 ? `
      <button onclick="reactivarCliente(${c.idCliente})">
        🔄 Reactivar cliente
      </button>
    ` : ""}
  </p>

      `).join("<hr>");

    });

}

// ✅ VALIDAR DUEÑO AL INSTANTE EN ALTAS PACIENTES
function validarRelacionDueno() {
    let idDueno = document.getElementById("idDueno").value.trim();
    let nombreDueno = document.getElementById("nombreDueno").value.trim();

    if (idDueno === "" || nombreDueno === "") return;

    fetch("http://localhost:3000/pacientes/validar-dueno", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idDueno: idDueno, nombreDueno: nombreDueno })
    })
    .then(res => res.json())
    .then(data => {
        if (!data.valido) {
            alert(data.mensaje);
        }
    })
    .catch(err => console.error("Error al validar dueño:", err));
}

// ✅ GUARDAR PACIENTE
function guardarPaciente() {
    // Captura de datos desde el HTML
    let datosPaciente = {
        idDueno: document.getElementById("idDueno").value.trim(),
        nombrePaciente: document.getElementById("nombrePaciente").value.trim(),
        especie: document.getElementById("especie").value.trim(),
        raza: document.getElementById("raza").value.trim(),
        edad_valor: document.getElementById("edad").value.trim(), // Tu input de edad (número)
        edad_tipo: document.getElementById("edadTipo").value,     // Tu select (Meses/Años)
        sexo: document.getElementById("sexo").value.trim(),              // Tu select de sexo
        peso: document.getElementById("peso").value.replace("kg").trim()        // Tu input de peso
    };

    if (!datosPaciente.idDueno || isNaN(datosPaciente.idDueno)) {
      alert("❌ ID del cliente inválido");
      return;
    }

    if (!datosPaciente.nombrePaciente || !datosPaciente.especie || !datosPaciente.raza) {
   alert("❌ NombrePaciente, especie y raza son obligatorios");
   return;
    }

    if (!datosPaciente.edad_valor || isNaN(datosPaciente.edad_valor)) {
      alert("❌ Edad inválida");
      return;
    }

    if (!datosPaciente.peso || isNaN(datosPaciente.peso)) {
      alert("❌ Peso inválido");
      return;
    }

    // Envío al servidor
    fetch("http://localhost:3000/paciente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datosPaciente)
    })
    .then(res => res.text())
    .then(data => alert(data))
    .catch(err => console.error("Error:", err));
}

// ✅ ACTUALIZAR EL CARD CONTADOR DE PACIENTES (CARD 2)
function actualizarContadorPacientes() {
    fetch("http://localhost:3000/pacientes/count")
    .then(res => res.json())
    .then(data => {
        // Suponiendo que tu segundo card tiene un ID específico para el número, por ejemplo 'totalPacientes'
        let cardPacientes = document.getElementById("totalPacientes");
        if (cardPacientes) {
            cardPacientes.innerText = data.total;
        }
    })
    .catch(err => console.error("Error al actualizar contador de pacientes:", err));
}


// ✅ FUNCIÓN PARA BUSCAR Y MOSTRAR PACIENTES
function buscarPacientes() {
    let input = document.getElementById("buscarPacienteInput").value.trim();
    let tablaBody = document.getElementById("tablaResultadosPacientes");

    if (input === "") {
        tablaBody.innerHTML = "";
        return;
    }

    fetch(`http://localhost:3000/pacientes/consulta?criterio=${input}`)
    .then(res => res.json())
    .then(data => {
        tablaBody.innerHTML = ""; // Limpiar tabla antes de mostrar resultados

        if (data.length === 0) {
            tablaBody.innerHTML = "<tr><td colspan='8'>No se encontraron resultados.</td></tr>";
            return;
        }

            // ✅ FUNCIÓN CORREGIDA PARA EL MAPEO DE DATOS
      data.forEach(p => {
          let row = document.createElement("tr");
          console.log("Datos recibidos del servidor:", data);
          
          // Aquí es donde definimos qué dato va en qué columna. 
          // Asegúrate de que este orden sea el mismo que tus encabezados <th> en el HTML.
          row.innerHTML = `
              <td>${p.idMascota}</td>
              <td>${p.idCliente}</td>
              <td>${p.nombre}</td>
              <td>${p.especie}</td>
              <td>${p.raza}</td>
              <td>${p.edad_valor ? p.edad_valor : 0} ${p.edad_tipo}</td>
              <td>${p.peso} kg</td>
              <td>${p.sexo || 'N/A'}</td>

          `;
          tablaBody.appendChild(row);
      });
    })
    .catch(err => console.error("Error al buscar:", err));
}


// ================= TELÉFONO =================
function validarTelefono(input) {
    input.value = input.value.replace(/\D/g, '');
    if (input.value.length > 10) {
        input.value = input.value.slice(0, 10);
    }
}

function formatearTelefono(input) {
    input.value = input.value
        .replace(/\D/g, '')
        .replace(/(\d{3})(\d{3})(\d{4})/, "$1-$2-$3");
}

// ================= CALENDARIO =================
function mostrarCalendario() {

  fetch("http://localhost:3000/agenda")
  .then(res => res.json())
  .then(citas => {
    console.log(citas);

    console.log("CITAS CALENDARIO:", citas);

   let contenedor = document.getElementById("calendarioConsultas");
    
    if (!contenedor) {
      console.error("No existe el contenedor calendarioConsultas");
      return;
    }

     contenedor.innerHTML = ""; // limpia
     let hoy = new Date();

      let meses = [];

      for (let i = 0; i < 3; i++) {
        let fecha = new Date(hoy.getFullYear(), hoy.getMonth() + i, 1);

        let nombreMes = fecha.toLocaleString("es-MX", { month: "long" });
        nombreMes = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);

        meses.push({
          nombre: `${nombreMes} ${fecha.getFullYear()}`,
          numero: fecha.getMonth(),
          año: fecha.getFullYear()
        });
      }


    // 👇 aquí dejas tu lógica original de pintar calendario

    // Ejemplo mínimo (solo para probar):
    if (citas.length === 0) {
      contenedor.innerHTML = "<p>No hay citas</p>";
      return;
    }

     meses.forEach(m => {
  contenedor.innerHTML += `
  <div class="mes">
    <h3>${m.nombre}</h3>
    
    <div class="dias-semana">
      <div>L</div>
      <div>M</div>
      <div>M</div>
      <div>J</div>
      <div>V</div>
      <div>S</div>
      <div>D</div>
    </div>

    <div class="dias-grid" id="mes-${m.nombre}"></div>
  </div>
`;

    });

        meses.forEach(m => {

          let contMes = document.getElementById("mes-" + m.nombre);

          let año = m.año;
          let numeroMes = m.numero;

        let primerDia = new Date(año, numeroMes, 1).getDay();
        primerDia = (primerDia === 0) ? 6 : primerDia - 1;
        // día de la semana
          let diasMes = new Date(año, numeroMes + 1, 0).getDate(); // días del mes

          // 🔹 llenar días vacíos antes del inicio
          for (let i = 0; i < primerDia; i++) {
            contMes.innerHTML += `<div></div>`;
          }

          // 🔹 pintar todos los días del mes
          for (let d = 1; d <= diasMes; d++) {

            let clase = "dia";

            // ✅ revisar si ese día tiene citas
            let tieneCita = citas.some(c => {
              let fecha = new Date(c.fecha);
              return (
                fecha.getDate() === d &&
                fecha.getMonth() === numeroMes &&
                fecha.getFullYear() === año
              );
            });

            let eventos = citas.filter(c => {
            let fecha = new Date(c.fecha);
            return (
              fecha.getDate() === d &&
              fecha.getMonth() === numeroMes &&
              fecha.getFullYear() === año
            );
          });

          if (eventos.length > 0) {

          let hayConsulta = eventos.some(e => e.tipo === "consulta");
          let hayLocal = eventos.some(e => e.tipoServicio === "local");
          let hayDomicilio = eventos.some(e => e.tipoServicio === "domicilio");

          // 👇 si hay mezcla
          if (
            (hayConsulta && hayLocal) ||
            (hayConsulta && hayDomicilio) ||
            (hayLocal && hayDomicilio)
          ) {
            clase += " multiple";
          }
          else if (hayConsulta) {
            clase += " consulta";
          }
          else if (hayLocal) {
            clase += " local";
          }
          else if (hayDomicilio) {
            clase += " domicilio";
          }

        }

      if (eventos.length > 0) {

      let hayConsulta = eventos.some(e => e.tipo === "consulta");
      let hayLocal = eventos.some(e => e.tipoServicio === "local");
      let hayDomicilio = eventos.some(e => e.tipoServicio === "domicilio");

      if (hayConsulta) {
        clase += " consulta";
      }
      else if (hayLocal) {
        clase += " local";
      }
      else if (hayDomicilio) {
        clase += " domicilio";
      }

    }

            contMes.innerHTML += `
  <div class="${clase}" onclick="agregarCita('${año}-${numeroMes+1}-${d}')">
    ${d}
  </div>
`;
          }

        });

  });

}

// ================= GENERAR MES (NUEVA FUNCIÓN FALTANTE) =================
function generarMes(mesNum, añoNum) {
    const calendario = document.getElementById("calendarioConsultas");
    
    // Ajustar si el mes es menor a 0 (año anterior) o mayor a 11 (año siguiente)
    let fechaAjustada = new Date(añoNum, mesNum, 1);
    let m = fechaAjustada.getMonth();
    let a = fechaAjustada.getFullYear();

    const nombresMeses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    
    let mesDiv = document.createElement("div");
    mesDiv.className = "mes";
    mesDiv.innerHTML = `<h3>${nombresMeses[m]} ${a}</h3>`;

    let diasSemana = ["L", "M", "M", "J", "V", "S", "D"];

let header = document.createElement("div");
header.style.display = "grid";
header.style.gridTemplateColumns = "repeat(7, 1fr)";

diasSemana.forEach(d => {
 let span = document.createElement("div");
 span.innerText = d;
 span.style.fontWeight = "bold";
 header.appendChild(span);
});

mesDiv.appendChild(header);


    let diasContenedor = document.createElement("div");
    diasContenedor.style.display = "grid";
    diasContenedor.style.gridTemplateColumns = "repeat(7, 1fr)";
    diasContenedor.style.gap = "5px";

    // Obtener cantidad de días del mes
    let totalDias = new Date(a, m + 1, 0).getDate();

// 🔥 calcular día inicio (lunes = 0)
let primerDia = new Date(a, m, 1).getDay();
primerDia = (primerDia === 0) ? 6 : primerDia - 1;

// 🔥 espacios vacíos antes del día 1
for (let i = 0; i < primerDia; i++) {
 let vacio = document.createElement("div");
 diasContenedor.appendChild(vacio);
}

    for (let dia = 1; dia <= totalDias; dia++) {
        let botonDia = document.createElement("button");
        botonDia.className = "dia";
        botonDia.innerText = dia;

        // Cambiar el color si ya tiene cita agendada en Local o Domicilio
        let fechaString = `${a}-${(m+1).toString().padStart(2,'0')}-${dia.toString().padStart(2,'0')}`;
      let citasDelDia = (window.consultas || []).filter(c => {
  return String(c.fecha).slice(0,10) === fechaString;
});
       let tieneLocal = citasDelDia.some(c => c.tipo === "local");
let tieneDomicilio = citasDelDia.some(c => c.tipo === "domicilio");

if (tieneLocal && tieneDomicilio) {
 // ✅ MITAD Y MITAD
 botonDia.style.background = "linear-gradient(45deg, #4CAF50 50%, #FFC107 50%)";
 botonDia.style.color = "white";
}
else if (tieneLocal) {
 botonDia.style.background = "#4CAF50";
 botonDia.style.color = "white";
}
else if (tieneDomicilio) {
 botonDia.style.background = "#FFC107";
}

          botonDia.onclick = () => {

    // ✅ Guardar la fecha seleccionada globalmente
    fechaSeleccionada = `${a}-${(m+1).toString().padStart(2,'0')}-${dia.toString().padStart(2,'0')}`;

    // ✅ Mostrar el formulario
    document.getElementById("formCita").classList.remove("oculto");
    };

        diasContenedor.appendChild(botonDia);
    }

    mesDiv.appendChild(diasContenedor);
    calendario.appendChild(mesDiv);
}

function iniciarCalendarioCompleto() {
    setTimeout(() => {
        const contenedor = document.getElementById("calendarioConsultas");

        if (!contenedor) {
            console.warn("⚠️ El contenedor no existe");
            return;
        }

        // ✅ primero traemos citas reales
        fetch("http://localhost:3000/citas")
        .then(res => res.json())
        .then(data => {

            // ✅ AQUÍ SE CREA LA VARIABLE GLOBAL
            window.consultas = data;

            contenedor.innerHTML = "";

            const hoy = new Date();

            for (let i = -1; i <= 1; i++) {
                let mesObjetivo = hoy.getMonth() + i;
                let añoObjetivo = hoy.getFullYear();
                generarMes(mesObjetivo, añoObjetivo);
            }

        })
        .catch(err => {
            console.error("Error al cargar citas:", err);
        });

    }, 100);
}


function abrirFormularioConsulta(tipo, botonDia, dia, mes, año) {

let idMascota = prompt("ID Mascota:");
if (!idMascota) return;

let nombreMascota = prompt("Nombre de la mascota:");
if (!nombreMascota) return;

let idCliente = prompt("ID Cliente:");
if (!idCliente) return;

let nombreCliente = prompt("Nombre del cliente:");
if (!nombreCliente) return;

// ✅ VALIDAR INMEDIATO
fetch("http://localhost:3000/validarCita", {
  method: "POST",
  headers: {"Content-Type": "application/json"},
  body: JSON.stringify({
    idCliente,
    nombreCliente,
    idMascota,
    nombreMascota
  })
})

.then(res => res.json())
.then(data => {

    if (!data.ok) {
        alert(data.mensaje);
        throw new Error("Validación fallida");
    }

    // ✅ SOLO SI PASA SIGUE
    let hora = prompt("Hora:");
    let motivo = prompt("Motivo:");

    let direccion = "Clínica Veterinaria";
    if (tipo === "domicilio") {
        direccion = prompt("Dirección:");
    }

    let fecha = `${año}-${mes.toString().padStart(2,'0')}-${dia.toString().padStart(2,'0')}`;

    return fetch("http://localhost:3000/citas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            idMascota,
            idCliente,
            nombreCliente,
            nombreMascota,
            fecha,
            hora,
            motivo,
            direccion,
            tipo
        })
    });

})
.then(res => {
    if (!res) {
        throw new Error("No hubo respuesta del servidor");
    }
    return res.text();
})
.then(msg => {
    alert(msg);
    mostrarCalendario();
    cargarTablasCitas();
})
.catch(err => {
    console.error("Error:", err);
});
}


// ================= CARGAR TABLAS =================
function cargarTablasCitas() {
  let tablaLocales = document.getElementById("tablaLocales");
  let tablaDomicilios = document.getElementById("tablaDomicilios");

  if (!tablaLocales || !tablaDomicilios) return;

  tablaLocales.innerHTML = "";
  tablaDomicilios.innerHTML = "";

  // ✅ TRAER DATOS DE MYSQL
  fetch("http://localhost:3000/citas")
    .then(res => res.json())
    .then(data => {

      // ✅ ORDENAR por fecha + hora (más próximas primero)
    data.sort((a, b) => {
     return new Date(a.fecha + ' ' + a.hora) - new Date(b.fecha + ' ' + b.hora);
    });

      // ✅ FILTRAR SOLO FUTURAS
     let pendientes = data.filter(c => c.estado !== "completada");

      if (pendientes.length === 0) {
        tablaLocales.innerHTML = "<tr><td colspan='8'>No hay visitas locales pendientes</td></tr>";
        tablaDomicilios.innerHTML = "<tr><td colspan='8'>No hay visitas a domicilio pendientes</td></tr>";
        return;
      }

      // ✅ RECORRER YA FILTRADAS
      pendientes.forEach(c => {

        let fila = `
          <tr>
            <td>${c.idCita}</td>
            <td>${c.idMascota}</td>
            <td>${c.idCliente}</td>
            <td>${c.fecha}</td>
            <td>${c.hora}</td>
            <td>${c.motivo}</td>
            <td>${c.direccion || "Clínica Veterinaria"}</td>
            <td>
              <button class="btn-completar" onclick="completarCita(${c.idCita})">✔ Completar</button>
              <button onclick="eliminarCita(${c.idCita})">🗑️</button>
            </td>
          </tr>
        `;

        if (c.tipo === "local") {
          tablaLocales.innerHTML += fila;
        } else if (c.tipo === "domicilio") {
          tablaDomicilios.innerHTML += fila;
        }

      });

    });
}


// ================= COMPLETAR CITA =================
function eliminarCita(id) {

  if (!confirm("¿Eliminar esta cita?")) return;

  fetch(`http://localhost:3000/citas/${id}`, {
    method: "DELETE"
  })
  .then(res => res.text()) // ✅ IMPORTANTE
  .then(msg => {
    alert(msg);

    // ✅ ACTUALIZAR TODO VISUAL
    cargarTablasCitas();
    mostrarCalendario();
    actualizarContadores();
  })
  .catch(err => {
    console.error(err);
  });
}



// ================= CALCULADORA =================
function calcularTotal() {
    let inputConsulta = document.getElementById("precioConsulta");
    let inputMedicamentos = document.getElementById("precioMedicamentos");
    let inputExtras = document.getElementById("precioExtras");

    if (!inputConsulta || !inputMedicamentos || !inputExtras) {
        alert("❌ Error: revisa los IDs de los inputs");
        return;
    }

    function calcular(valor) {
        if (!valor) return 0;
        try {
            valor = valor.replace(/\s+/g, '');
            return Function('"use strict";return (' + valor + ')')();
        } catch {
            return 0;
        }
    }

    let consulta = calcular(inputConsulta.value);
    let medicamentos = calcular(inputMedicamentos.value);
    let extras = calcular(inputExtras.value);
    let total = consulta + medicamentos + extras;

    document.getElementById("resultadoPago").innerText = "Total: $" + total;
    totalCalculado = true;
}


// ================= VALIDAR CÉDULA PROFESIONAL =================
function validarCedula(cedula) {
    // Regex: Mínimo 7 y máximo 8 dígitos
    const regex = /^\d{7,8}$/;
    return regex.test(cedula);
}


// ================= VETERINARIOS =================
async function guardarVeterinario() {
    const msgElemento = document.getElementById("msgVeterinario"); // Asegúrate de tener este elemento en tu HTML
    
    // 1. Obtener valores
    const nombre = document.getElementById("nombreVet")?.value;
    const especialidad = document.getElementById("especialidadVet")?.value;
    const telefono = document.getElementById("telefonoVet")?.value;
    const cedula = document.getElementById("cedulaVet")?.value;


    // 2. Validación básica
    if (!nombre || !especialidad || !telefono || !cedula) {
        msgElemento.innerText = "❌ Debes llenar todos los campos";
        msgElemento.style.color = "red";
        return;
    }

    try {
        const response = await fetch("http://localhost:3000/veterinario/registrar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                nombre: nombre,
                especialidad: especialidad,
                telefono: telefono,
                cedulaProfesional: cedula // Asegúrate de que el nombre aquí sea 'cedulaProfesional'
            })
        });

                const data = await response.json(); // Ahora esto sí funcionará

        if (data.ok) {
            msgElemento.innerText = data.mensaje; // Usará el mensaje del servidor
            msgElemento.style.color = "green";
        } else {
            msgElemento.innerText = "⚠️ " + data.mensaje; // Aquí verás qué dice el servidor
            msgElemento.style.color = "orange";
        }
    } catch (error) {
        console.error("Error al conectar:", error);
        msgElemento.innerText = "❌ Error de conexión con el servidor";
    }
}


// ✅ CARGAR VETERINARIOS EN LA TABLA
function mostrarVeterinarios() {
    fetch("http://localhost:3000/veterinarios")
    .then(res => res.json())
    .then(data => {
        const tbody = document.getElementById("listaVeterinarios");
        tbody.innerHTML = "";
        
        data.forEach(v => {
            tbody.innerHTML += `
                <tr>
                    <td>${v.nombre}</td>
                    <td>${v.especialidad}</td>
                    <td>${v.cedulaProfesional}</td>
                    <td>${v.telefono}</td>
                    <td>
                        <button onclick="editarVet(${v.idVeterinario})">✏️</button>
                        <button onclick="eliminarVet(${v.idVeterinario})" style="color:red">🗑️</button>
                    </td>
                </tr>
            `;
        });
    });
}

function editarVet(id) {
    document.getElementById("buscarVeterinarioMod").value = id;
    editarVeterinario();
}

function eliminarVet(id) {
    eliminarVeterinario(id);
}


// ================= GENERAR TICKET =================
function generarTicket() {
    if (!totalCalculado) {
        alert("❌ Debes calcular el total antes de generar el ticket");
        return;
    }

    let veterinario = document.getElementById("selectVeterinario").value;
    let consulta = document.getElementById("precioConsulta").value;
    let medicamentos = document.getElementById("precioMedicamentos").value;
    let extras = document.getElementById("precioExtras").value;

    if (!consulta && !medicamentos && !extras) {
        alert("❌ Debes ingresar al menos un valor para generar el ticket");
        return;
    }

    let totalTexto = document.getElementById("resultadoPago").innerText;
    let fecha = new Date().toLocaleString();
    let folio = "FOLIO-" + Math.floor(Math.random() * 1000);
    let detalle = "";

    if (consulta && consulta != 0) detalle += "Consulta: $" + consulta + "\n";
    if (medicamentos && medicamentos != 0) detalle += "Medicamentos: $" + medicamentos + "\n";
    if (extras && extras != 0) detalle += "Extras: $" + extras + "\n";

    let ticket = `
----------------------------------
            SALUD ANIMAL
----------------------------------
Folio: ${folio}
Fecha: ${fecha}

Dirección:
Calle Ignacio Maya #57
Iguala de la Independencia, Guerrero

Atendió: ${veterinario}

----------------------------------
${detalle}----------------------------------
${totalTexto}
----------------------------------
     Gracias por su visita 🐾
`;

  document.getElementById("ticketResultado").innerHTML = `<pre>${ticket}</pre>`;
}

// ================= ACTUALIZAR RESGISTROS EN CARDS =================
window.onload = function () {

  // ✅ SOLO EJECUTAR SI ES DASHBOARD
  if (document.getElementById("calendarioConsultas")) {
    mostrarCalendario();
    cargarTablasCitas();
  }

  if (document.getElementById("listaClientes")) {
    mostrarListaClientes();
  }

  if (document.getElementById("listaPacientes")) {
    mostrarListaPacientes();
  }

  if (document.getElementById("tablaVeterinarios")) {
    cargarVeterinarios();
  }

  if (typeof actualizarClientesDashboard === "function") {
    actualizarClientesDashboard();
  }

  if (typeof actualizarPacientesDashboard === "function") {
    actualizarPacientesDashboard();
  }

  if (typeof actualizarConsultasDashboard === "function") {
    actualizarConsultasDashboard();
  }

  if (typeof actualizarContadores === "function") {
    actualizarContadores();
  }

  if (typeof actualizarCitasDashboard === "function") {
  actualizarCitasDashboard();
  }
};


// ================= GENERAR PDF =================
function generarPDF() {
  const { jsPDF } = window.jspdf;

  // 1. Recopilar datos desde el formulario HTML
  let idCliente = document.getElementById("recetaCliente").value;
  let idMascota = document.getElementById("recetaMascota").value;
  let tratamiento = document.getElementById("recetaTratamiento").value;
  let veterinario = document.getElementById("recetaVet").value;
  let medicamento = document.getElementById("medicamento").value;
  let dosis = document.getElementById("dosis").value;
  let duracion = document.getElementById("duracion").value;

  if (!idCliente || !idMascota) {
    alert("❌ IDs requeridos");
    return;
  }

  // ✅ TRAER NOMBRE CLIENTE
  fetch("http://localhost:3000/clientes/" + idCliente)
  .then(res => res.json())
  .then(clienteData => {

    if (clienteData.length === 0) {
      alert("❌ Cliente no existe");
      return;
    }

    let nombreCliente = clienteData[0].nombre;

    // ✅ TRAER NOMBRE MASCOTA
    fetch("http://localhost:3000/pacientes/" + idMascota)
    .then(res => res.json())
    .then(mascotaData => {

      if (mascotaData.length === 0) {
        alert("❌ Mascota no existe");
        return;
      }

      // Estructuramos de forma segura las variables que provienen de tu base de datos.
      // Si cuentas con campos extras de peso, edad, sexo, etc., se agregarán solos; de lo contrario toman valores por defecto elegantes.
      let nombreMascota = mascotaData[0].nombre;
      let razaMascota   = mascotaData[0].raza || "N/A";
      let sexoMascota   = document.getElementById("recetaSexo")?.value.trim() || mascotaData[0].sexo || "N/A";
      let edadValor     = mascotaData[0].edad_valor;
      let edadTipo      = mascotaData[0].edad_tipo || "";
      let edadMascota   = (edadValor !== null && edadValor !== undefined && edadValor !== "") ? (edadValor + " " + edadTipo).trim() : "N/A";
      let tempMascotaEl = document.getElementById("recetaTemperatura");
      let tempMascota   = tempMascotaEl ? tempMascotaEl.value.trim() : "";
      tempMascota       = tempMascota || "N/A";
      let pesoMascota   = mascotaData[0].peso !== null && mascotaData[0].peso !== undefined ? String(mascotaData[0].peso) : "N/A";

      // Instanciamos el PDF en orientación vertical, unidades por milímetro y tamaño A4 (210mm x 297mm)
      let doc = new jsPDF("p", "mm", "a4");
      let fecha = new Date().toLocaleDateString();

      // Creamos las instancias de imágenes en memoria para controlar la carga asíncrona en paralelo
      let imgEncabezado = new Image();
      let imgPiePagina  = new Image();

      imgEncabezado.src = "encabezado.jpg";
      imgPiePagina.src  = "piePagina.jpg";

      // Esperamos que ambas imágenes terminen de cargar desde la carpeta local para evitar PDFs en blanco
      let imagenesCargadas = 0;
      function alCargarImagen() {
        imagenesCargadas++;
        if (imagenesCargadas === 2) {
          construirDocumento();
        }
      }

      imgEncabezado.onload = alCargarImagen;
      imgPiePagina.onload  = alCargarImagen;

      // Manejadores en caso de que ocurra algún error con el nombre de archivo o extensión (.jpg)
      imgEncabezado.onerror = () => alert("❌ No se encontró 'encabezado.jpg' en public_html");
      imgPiePagina.onerror  = () => alert("❌ No se encontró 'piePagina.jpg' en public_html");

      // ==========================================================
      // 📝 FUNCIÓN INTERNA: MAQUETACIÓN DEL PDF CON BUEN FORMATO
      // ==========================================================
      function construirDocumento() {
        
        // A) Insertar Encabezado de la Veterinaria (Abarca todo el ancho superior)
        // Medidas calculadas de forma estándar para un membrete estilizado (Alto: 42mm)
        doc.addImage(imgEncabezado, "JPEG", 0, 0, 210, 42);

        // B) Configurar Fuente base para el bloque técnico de datos
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(44, 62, 80); // Color azul institucional oscuro muy profesional

        // C) Renderizado de Datos Clínicos del Formulario en Columnas Limpias e Identadas
        let fila1Y = 54;
        doc.text("FECHA:", 14, fila1Y);
        doc.setFont("Helvetica", "normal");
        doc.text(fecha, 32, fila1Y);

        doc.setFont("Helvetica", "bold");
        doc.text("EXPEDIENTE:", 110, fila1Y);
        doc.setFont("Helvetica", "normal");
        doc.text(String(idMascota), 140, fila1Y);

        // --- Línea Divisoria Sutil ---
        doc.setDrawColor(220, 225, 230);
        doc.line(14, fila1Y + 4, 196, fila1Y + 4);

        // --- Fila de Información de la Mascota ---
        let fila2Y = 66;
        doc.setFont("Helvetica", "bold"); doc.text("PACIENTE:", 14, fila2Y);
        doc.setFont("Helvetica", "normal"); doc.text(nombreMascota, 38, fila2Y);

        doc.setFont("Helvetica", "bold"); doc.text("RAZA:", 100, fila2Y);
        doc.setFont("Helvetica", "normal"); doc.text(razaMascota, 115, fila2Y);

        doc.setFont("Helvetica", "bold"); doc.text("SEXO:", 160, fila2Y);
        doc.setFont("Helvetica", "normal"); doc.text(sexoMascota, 175, fila2Y);

        // --- Fila de Parámetros Médicos ---
        let fila3Y = 74;
        doc.setFont("Helvetica", "bold"); doc.text("EDAD:", 14, fila3Y);
        doc.setFont("Helvetica", "normal"); doc.text(edadMascota, 30, fila3Y);

        doc.setFont("Helvetica", "bold"); doc.text("TEMP:", 65, fila3Y);
        doc.setFont("Helvetica", "normal"); doc.text(tempMascota + " °C", 80, fila3Y);

        doc.setFont("Helvetica", "bold"); doc.text("PESO:", 115, fila3Y);
        doc.setFont("Helvetica", "normal"); doc.text(pesoMascota + " kg", 130, fila3Y);

        // --- Doble línea divisoria estructural para separar la sección técnica ---
        doc.setDrawColor(44, 62, 80);
        doc.setLineWidth(0.4);
        doc.line(14, fila3Y + 6, 196, fila3Y + 6);

        // ==========================================================
        // 💊 CUERPO CENTRAL DE LA RECETA (Prescripción Médica)
        // ==========================================================
        let cuerpoY = 96;

        // Signo internacional de prescripción (Rp / Rx) estilizado
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(30, 41, 59);
        doc.text("Rp.", 14, cuerpoY);

        // Medicamento y dosis en formato destacado
        doc.setFontSize(11);
        doc.setFont("Helvetica", "bold");
        doc.text("Medicamento Prescrito:", 14, cuerpoY + 10);
        
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(51, 65, 85);
        doc.text(`• ${medicamento}`, 18, cuerpoY + 17);
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Indicación: Tomar o aplicar ${dosis} — por un periodo de ${duracion}.`, 22, cuerpoY + 23);

        // Bloque estructurado de Indicaciones Generales / Tratamiento sugerido
        doc.setFontSize(11);
        doc.setFont("Helvetica", "bold");
        doc.setTextColor(30, 41, 59);
        doc.text("Indicaciones y Tratamiento General:", 14, cuerpoY + 36);

        doc.setFont("Helvetica", "normal");
        doc.setTextColor(51, 65, 85);
        
        // El método splitTextToSize divide el texto de manera inteligente para que respete los márgenes laterales del papel A4
        let lineasTratamiento = doc.splitTextToSize(tratamiento, 175);
        doc.text(lineasTratamiento, 14, cuerpoY + 44);

        // Datos del Dueño/Responsable impresos de manera limpia antes del pie de página
        doc.setFontSize(9);
        doc.setFont("Helvetica", "bold");
        doc.setTextColor(100);
        doc.text("Propietario de la mascota: ", 14, 235);
        doc.setFont("Helvetica", "normal");
        doc.text(nombreCliente, 55, 235);

        doc.setFont("Helvetica", "bold");
        doc.text("Médico Veterinario: ", 14, 240);
        doc.setFont("Helvetica", "normal");
        doc.text(veterinario, 45, 240);

        // D) Insertar el Pie de Página Oficial (Posicionado justo en el límite inferior de la hoja A4)
        // Altura de 45mm calculada para albergar los teléfonos y correos preimpresos sin pisar el contenido
        doc.addImage(imgPiePagina, "JPEG", 0, 252, 210, 45);

        // E) Ejecutar descarga directa
        let nombreArchivo = `Receta_${nombreCliente}_${nombreMascota}_${fecha.replace(/\//g,"-")}.pdf`;
        doc.save(nombreArchivo);
      }

    });
  });
}

// ================= EDITAR CLIENTE =================
function buscarCliente() {
    let id = document.getElementById("idBuscarCliente").value;
    let cliente = clientes.find(c => c.id === id);

    if (!cliente) {
        alert("❌ Cliente no encontrado");
        return;
    }

    document.getElementById("formEditarCliente").style.display = "block";
    document.getElementById("nuevoNombreCliente").value = cliente.nombre;
    document.getElementById("nuevoTelefono").value = cliente.telefono;
    document.getElementById("nuevaDireccion").value = cliente.direccion;
}



// ================= EDITAR PACIENTE =================
// 1. Cargar datos al buscar
function cargarPacienteParaModificar() {
    const id = document.getElementById("modIdMascota").value;
    
    fetch(`http://localhost:3000/paciente/buscar/${id}`)
    .then(res => res.json())
    .then(p => {
    // 1. Asegúrate de mostrar el formulario ANTES de llenar los datos
    document.getElementById("formularioModificacion").style.display = "block"; 
    
    // 2. Verifica si el elemento existe en el DOM
    const inputNombre = document.getElementById("modPacNombre");
    if (inputNombre) {
        inputNombre.value = p.nombre;
    } else {
        console.error("No se encontró el elemento con ID 'modPacNombre'");
    }
    // ... resto de los campos
        // Verifica que estos IDs existan en tu HTML
        document.getElementById("modEspecie").value = p.especie;
        document.getElementById("modRaza").value = p.raza;
        document.getElementById("modEdad").value = p.edad_valor;
        document.getElementById("modEdadTipo").value = p.edad_tipo ? p.edad_tipo.toLowerCase() : "años";
        document.getElementById("modSexo").value = p.sexo || "";
        document.getElementById("modPeso").value = p.peso;
    })
    .catch(() => alert("Error: No se pudo recuperar la información del paciente."));
}

// 2. Guardar cambios
function guardarModificacion() {
    const datos = {
        idMascota: document.getElementById("modIdMascota").value,
        nombre: document.getElementById("modPacNombre").value,
        especie: document.getElementById("modEspecie").value,
        raza: document.getElementById("modRaza").value,
        sexo: document.getElementById("modSexo").value,
        edad_valor: document.getElementById("modEdad").value,
        edad_tipo: document.getElementById("modEdadTipo").value,
        peso: document.getElementById("modPeso").value
    };

    fetch("http://localhost:3000/paciente/actualizar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    })
    .then(res => res.text())
    .then(msg => alert(msg));
}



// ================= ELIMINAR CLIENTE =================
function buscarEliminarCliente() {

  let id = document.getElementById("idEliminarCliente").value;

  fetch("http://localhost:3000/cliente/" + id)
    .then(res => res.json())
    .then(data => {

      let contenedor = document.getElementById("infoEliminarCliente");

      if (data.length === 0) {
        contenedor.innerHTML = "❌ Cliente no encontrado";
        return;
      }

      let cliente = data[0];

      contenedor.innerHTML = `
        <div style="margin-top:10px;">
          <p><b>ID:</b> ${cliente.idCliente}</p>
          <p><b>Nombre:</b> ${cliente.nombre}</p>
          <p><b>Teléfono:</b> ${cliente.telefono}</p>
          <p><b>Dirección:</b> ${cliente.direccion}</p>

          <button onclick="eliminarCliente(${cliente.idCliente})">
            🗑️ Eliminar
          </button>
        </div>
      `;
    });

}


function eliminarCliente(id) {

  let confirmar = confirm(
    "⚠️ ¿Seguro que deseas eliminar este cliente?"
  );

  if (!confirmar) return;

  fetch("http://localhost:3000/cliente/" + id, {
    method: "DELETE"
  })
  .then(res => res.text())
  .then(data => {
    alert(data);

    document.getElementById("infoEliminarCliente").innerHTML = "";
  });

}

// ================= ELIMINAR PACIENTE =================
function buscarParaEliminar() {
    const id = document.getElementById("delIdMascota").value;
    
    fetch(`http://localhost:3000/paciente/buscar/${id}`)
    .then(res => res.json())
    .then(p => {
        // Llenamos la ficha con los datos completos
        document.getElementById("verNombre").innerText = p.nombre;
        document.getElementById("verEspecie").innerText = p.especie;
        document.getElementById("verRaza").innerText = p.raza;
        document.getElementById("verSexo").innerText = p.sexo || "N/A";
        document.getElementById("verEdad").innerText = `${p.edad_valor} ${p.edad_tipo}`;
        document.getElementById("verPeso").innerText = `${p.peso} kg`;
        
        // Mostramos el contenedor
        document.getElementById("fichaPaciente").style.display = "block";
    })
    .catch(() => alert("❌ Paciente no encontrado"));
}


// ================= ELIMINAR VETERINARIO =================
function buscarVeterinarioParaEliminar() {

  let id = document.getElementById("delIdVeterinario").value;

  if (!id) {
    alert("❌ Ingresa un ID");
    return;
  }

  fetch("http://localhost:3000/veterinarios/" + id)
  .then(res => res.json())
  .then(data => {

    if (!data) {
      alert("❌ Veterinario no encontrado");
      return;
    }

    // ✅ mostrar ficha
    document.getElementById("fichaVeterinario").style.display = "block";

    document.getElementById("verNombreVet").innerText = data.nombre;
    document.getElementById("verEspecialidad").innerText = data.especialidad;
    document.getElementById("verTelefono").innerText = data.telefono;
    document.getElementById("verCedula").innerText = data.cedulaProfesional;

  })
  .catch(() => {
    alert("❌ Error al buscar veterinario");
  });

}



function eliminarPaciente() {
    const id = document.getElementById("delIdMascota").value;
    
    fetch(`http://localhost:3000/paciente/eliminar/${id}`, { method: "DELETE" })
    .then(res => res.text())
    .then(msg => {
        alert(msg);
        document.getElementById("fichaPaciente").style.display = "none"; // Ocultar tras borrar
        document.getElementById("delIdMascota").value = "";
    });
}


function validarMascotaReceta() {
    let id = document.getElementById("recetaMascota").value;
    let mascota = pacientes.find(p => p.id === id);
    if (!mascota) {
        alert("❌ El ID de la mascota no existe");
        document.getElementById("recetaMascota").value = "";
        return;
    }
}

// ================= AUXILIARES CITAS =================
function convertirFecha(fechaStr) {
  if (!fechaStr || typeof fechaStr !== "string" || !fechaStr.includes("/")) {
    return new Date(0); // Si la fecha está rota o vacía, la manda al inicio de los tiempos para que no rompa el script
  }
  let partes = fechaStr.split("/");
  return new Date(partes[2], partes[1] - 1, partes[0]);
}


// ================= ELIMINAR CITA =================


// ================= LIMPIAR FORMULARIOS AL CAMBIAR DE APARTADO =================
function limpiarTodosLosFormularios() {
    // 1. Vacía todos los inputs de texto, número, fecha y demás campos de formulario
    document.querySelectorAll("input").forEach(input => {
       const type = input.type.toLowerCase();
       if (["button", "submit", "reset", "checkbox", "radio", "file"].includes(type)) return;
       input.value = "";
    });

    document.querySelectorAll("textarea").forEach(textarea => {
       textarea.value = "";
    });

    document.querySelectorAll("select").forEach(select => {
       select.selectedIndex = 0;
    });

    // 2. Oculta los bloques contenedores de edición que se abren con botones secundarios
    const formEditarCliente = document.getElementById("formEditarCliente");
    if (formEditarCliente) formEditarCliente.style.display = "none";

    const formEditarPacientes = document.getElementById("formEditarPacientes");
    if (formEditarPacientes) formEditarPacientes.style.display = "none";

    const fichaVeterinario = document.getElementById("fichaVeterinario");
    if (fichaVeterinario) {
      fichaVeterinario.style.display = "none";
      fichaVeterinario.querySelectorAll("span").forEach(span => span.innerText = "");
    }

    // 3. Limpia los contenedores de texto dinámicos de búsquedas y bajas
    const divsConsultasBajas = [
        "resultadoCliente", "infoEliminarCliente", 
        "resultadoPacientes", "infoEliminarPacientes", "ticketResultado",
        "resultadoVeterinario", "tablaHistorial", "datosGenerales", "listaConsultas",
        "listaDiagnosticos", "listaVacunas"
    ];
    divsConsultasBajas.forEach(id => {
        let elemento = document.getElementById(id);
        if (elemento) elemento.innerHTML = "";
    });

    // 4. Resetea los estados del módulo de pagos
    const resultadoPago = document.getElementById("resultadoPago");
    if (resultadoPago) resultadoPago.innerText = "Total: $0";
    totalCalculado = false;



    // 🔥 LIMPIAR EXPEDIENTE CLÍNICO
    let datos = document.getElementById("datosGenerales");
      if (datos) datos.innerHTML = "";

    let consultas = document.getElementById("listaConsultas");
    if (consultas) consultas.innerHTML = "";

    let diagList = document.getElementById("listaDiagnosticos");
    if (diagList) diagList.innerHTML = "";

    let vacunas = document.getElementById("listaVacunas");
    if (vacunas) vacunas.innerHTML = "";

    let v1 = document.getElementById("nombreVacuna");
    let v2 = document.getElementById("fechaVacuna");

    if (v1) v1.value = "";
    if (v2) v2.value = "";
}


// ================= SECCIÓN MODIFICAR CLIENTES =================

// Función para buscar al cliente y cargar sus datos en las cajas de texto
function buscarClienteModificar() {
    const idBuscar = document.getElementById("buscarClienteMod").value.trim();
    const txtMsg = document.getElementById("msgModificacion");

    if (!idBuscar) {
        alert("⚠️ Por favor, introduce el ID del cliente a buscar.");
        return;
    }

    // Limpiamos mensajes previos
    if (txtMsg) txtMsg.innerText = "";

    fetch(`http://localhost:3000/clientes/modificar/buscar/${idBuscar}`)
    .then(res => res.json())
    .then(data => {
        if (!data || data.length === 0) {
            alert("❌ No se encontró ningún cliente con ese ID.");
            // Limpiamos los campos si no se encuentra
            document.getElementById("modIdCliente").value = "";
            document.getElementById("modNombre").value = "";
            document.getElementById("modTelefono").value = "";
            document.getElementById("modDireccion").value = "";
            return;
        }

        // Como es una consulta por ID, tomamos el primer resultado [0]
        const cliente = data[0];

        // Rellenamos las cajitas del formulario con los valores actuales de la BD
        document.getElementById("modIdCliente").value = cliente.idCliente;
        document.getElementById("modNombre").value = cliente.nombre;
        document.getElementById("modTelefono").value = cliente.telefono;
        document.getElementById("modDireccion").value = cliente.direccion;
    })
    .catch(err => {
        console.error("Error al buscar cliente para modificar:", err);
        alert("❌ Error de conexión al buscar el cliente.");
    });
}

// Función para enviar los datos modificados al servidor
function guardarModificacionCliente() {
    const idCliente = document.getElementById("modIdCliente").value;
    const nombre = document.getElementById("modNombre").value.trim();
    const telefono = document.getElementById("modTelefono").value.trim();
    const direccion = document.getElementById("modDireccion").value.trim();
    const txtMsg = document.getElementById("msgModificacion");

    if (!idCliente) {
        alert("⚠️ Primero debes buscar un cliente válido.");
        return;
    }

    if (!nombre || !telefono || !direccion) {
        alert("⚠️ Todos los campos (Nombre, Teléfono y Dirección) son obligatorios.");
        return;
    }

    const clienteActualizado = {
        nombre: nombre,
        telefono: telefono,
        direccion: direccion
    };

    fetch(`http://localhost:3000/clientes/actualizar/${idCliente}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(clienteActualizado)
    })
    .then(res => res.text())
    .then(data => {
        alert(data); // Muestra el mensaje de éxito ("✅ Cliente actualizado correctamente")

        if (data.includes("correctamente") || data.includes("✅")) {
            // Limpiamos todo el formulario de modificación
            document.getElementById("buscarClienteMod").value = "";
            document.getElementById("modIdCliente").value = "";
            document.getElementById("modNombre").value = "";
            document.getElementById("modTelefono").value = "";
            document.getElementById("modDireccion").value = "";
            
            // Refrescar las listas globales por si están visibles en otro lado
            if (typeof mostrarListaClientes === "function") {
                mostrarListaClientes();
            }
        }
    })
    .catch(err => {
        console.error("Error al actualizar cliente:", err);
        alert("❌ Error de conexión con el servidor al intentar actualizar.");
    });
}



function actualizarClientesDashboard() {

  fetch("http://localhost:3000/cliente/count")
    .then(res => res.json())
    .then(data => {

      let card = document.querySelector(".card-box h2");

      if (card) {
        card.innerText = data.total;
      }

    });

}


// ================= CONTINUAR CITA DESPUÉS DE VALIDACIONES =================
function continuarCita() {

    let hora = prompt("Hora:");
    if (!hora) return;

    let motivo = prompt("Motivo:");
    if (!motivo) return;

    let direccion = "Clínica Veterinaria";
    if (tipo === "domicilio") {
        direccion = prompt("Dirección:");
        if (!direccion) return;
    }

    let fecha = `${año}-${mes.toString().padStart(2,'0')}-${dia.toString().padStart(2,'0')}`;

    let consulta = {
        idCita: Date.now(),
        idMascota: idMascota,
        idCliente: idCliente,
        fecha: fecha,
        hora: hora,
        motivo: motivo,
        direccion: direccion,
        tipo: tipo,
        estado: "pendiente"
    };

    mostrarCalendario();

    alert("✅ Consulta guardada");
}

// ================= ACTUALIZAR CONTADOR DE CITAS EN DASHBOARD =================
// ================= ACTUALIZAR CONTADOR DE CITAS EN DASHBOARD (AL AGENDAR NUEVA CITA) =================
function actualizarConsultasDashboard() {

  fetch("http://localhost:3000/consultas/count")
  .then(res => res.json())
  .then(data => {

    // ⚠️ mejor usar ID si puedes
   let card = document.getElementById("totalConsultas");
    if (card) {
      card.innerText = data.total;
    }

  });

}


//======BOTÓN DE LEÍDO/HECHO=====
function marcarHecha(id) {
  fetch("http://localhost:3000/citas/completar/" + id, {
    method: "POST"
  })
  .then(res => res.text())
  .then(msg => {
    alert(msg);

    cargarTablasCitas();
    mostrarCalendario();

    // ✅ ESTA LÍNEA ES CLAVE
    actualizarConsultasDashboard();
  });
}


//================== CARGAR HISTORIAL DE CONSULTAS EN DASHBOARD =================
function cargarHistorial() {

  fetch("http://localhost:3000/historial")
  .then(res => res.json())
  .then(data => {


    let tabla = document.getElementById("tablaHistorial");

    if (!tabla) return;

    tabla.innerHTML = "";

    if (data.length === 0) {
      tabla.innerHTML = "<tr><td colspan='4'>Sin registros</td></tr>";
      return;
    }

    data.forEach(h => {

      tabla.innerHTML += `
        <tr>
          <td>${h.fecha}</td>
          <td>${h.mascota}</td>
          <td>${h.cliente}</td>
          <td>${h.observaciones}</td>
        </tr>
      `;

    });

  });

}


//================= BUSCAR VETERINARIO =================
function consultarVeterinario() {

    let termino = document.getElementById("inputBuscarVet").value;
    termino = termino.trim();

if (termino.length < 3) {
    alert("❌ Escribe al menos 3 caracteres para buscar");
    return;
}

  fetch("http://localhost:3000/veterinario/buscar/" + termino)
    .then(res => res.json())
    .then(data => {

      let resultado = document.getElementById("resultadoVeterinario");

      if (data.length === 0) {
        resultado.innerHTML = "❌ No encontrado";
        return;
      }

      resultado.innerHTML = data.map(c => `
        <p>
          <b>ID:</b> ${c.idVeterinario}<br>
          <b>Nombre:</b> ${c.nombre}<br>
          <b>Especialidad:</b> ${c.especialidad}<br>
          <b>Telefono:</b> ${c.telefono}<br>
          <b>Cedula:</b> ${c.cedulaProfesional}
          <b>Estado:</b> ${c.activo == 1 ? "✅ Activo" : "❌ Inactivo"}<br>
        </p>
      `).join("<hr>");

    });

}


// ================= ELIMINAR VETERINARIO =================
function eliminarVeterinario(id) {

  if (!confirm("¿Eliminar veterinario?")) return;

  fetch("http://localhost:3000/veterinarios/" + id, {
    method: "DELETE"
  })
  .then(res => res.json())
    .then(data => {
      alert(data.mensaje);
      mostrarSeccion("vet_bajas");
    });

}

function reactivarVeterinario(id) {
  if (!id) {
    alert("❌ Ingresa el ID del veterinario para reactivar");
    return;
  }

  if (!confirm("¿Reactivar veterinario?")) return;

  fetch("http://localhost:3000/veterinario/reactivar/" + id, {
    method: "PUT"
  })
  .then(res => res.text())
  .then(msg => {
    alert(msg);
    mostrarSeccion("vet_bajas");
  })
  .catch(() => {
    alert("❌ Error al intentar reactivar el veterinario");
  });
}


// ================= EDITAR VETERINARIO (VERSIÓN COMPLETA) =================
function editarVeterinario() {
    const idBuscar = document.getElementById("buscarVeterinarioMod").value.trim();
    const txtMsg = document.getElementById("msgModificacion");

    if (!idBuscar) {
        alert("⚠️ Por favor, introduce el ID del veterinario a buscar.");
        return;
    }

    // Limpiamos mensajes previos
    if (txtMsg) txtMsg.innerText = "";

    fetch(`http://localhost:3000/veterinario/modificar/buscar/${idBuscar}`)
    .then(res => res.json())
    .then(data => {
        if (!data || data.length === 0) {
            alert("❌ No se encontró ningún veterinario con ese ID.");
            // Limpiamos los campos si no se encuentra
            document.getElementById("modIdVeterinario").value = "";
            document.getElementById("modNombreVet").value = "";
            document.getElementById("modEspecialidad").value = "";
            document.getElementById("modTelVet").value = "";
            document.getElementById("modCedula").value = "";
            return;
        }

        // Como es una consulta por ID, tomamos el primer resultado [0]
        const veterinario = data[0];

        // Rellenamos las cajitas del formulario con los valores actuales de la BD
        document.getElementById("modIdVeterinario").value = veterinario.idVeterinario;
        document.getElementById("modNombreVet").value = veterinario.nombre;
        document.getElementById("modEspecialidad").value = veterinario.especialidad;
        document.getElementById("modTelVet").value = veterinario.telefono;
        document.getElementById("modCedula").value = veterinario.cedulaProfesional;
    })
    .catch(err => {
        console.error("Error al buscar veterinario para modificar:", err);
        alert("❌ Error de conexión al buscar el veterinario.");
    });
}

// Función para enviar los datos modificados al servidor
function guardarModificacionVeterinario() {
    const idVeterinario = document.getElementById("modIdVeterinario").value;
    const nombre = document.getElementById("modNombreVet").value.trim();
    const especialidad = document.getElementById("modEspecialidad").value.trim();
    const telefono = document.getElementById("modTelVet").value.trim();
    const cedula = document.getElementById("modCedula").value.trim();
    const txtMsg = document.getElementById("msgModificacion");

    if (!idVeterinario) {
        alert("⚠️ Primero debes buscar un veterinario válido.");
        return;
    }

    if (!nombre || !especialidad || !telefono || !cedula) {
        alert("⚠️ Todos los campos son obligatorios.");
        return;
    }

    // ✅ ENVIAMOS EL OBJETO COMPLETO CON EL ID
    const veterinarioActualizado = {
        idVeterinario: idVeterinario,
        nombre: nombre,
        especialidad: especialidad,
        telefono: telefono,
        cedulaProfesional: cedula
    };

    fetch("http://localhost:3000/veterinario/actualizar/" + idVeterinario, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(veterinarioActualizado)
    })
    .then(res => res.json())
    // ... dentro de tu función guardarModificacionVeterinario ...
.then(data => {
    // 1. Alert para no depender del mensaje en pantalla
    alert(data.mensaje); 

    // 2. Intento seguro de actualizar el DOM
    try {
        const txtMsg = document.getElementById("msgModificacion");
        if (txtMsg) {
            txtMsg.style.color = data.ok ? "green" : "red";
            txtMsg.innerText = (data.ok ? "✅ " : "❌ ") + data.mensaje;
        } else {
            console.warn("⚠️ Aviso: El elemento 'msgModificacion' no existe en el DOM en este momento.");
        }
    } catch (e) {
        console.error("Error al intentar actualizar el mensaje:", e);
    }
})
}


// ================= BUSCAR MASCOTAS EN HISTORIAL =================
function buscarMascotas() {

  let valor = document.getElementById("buscarMascota").value;
  let tabla = document.getElementById("tablaHistorial");

  // ✅ SI ESTÁ VACÍO → LIMPIAR TABLA Y NO BUSCAR
  if (!valor) {
    tabla.innerHTML = ""; // 🔥 BORRA RESULTADOS
    return;
  }

  fetch("http://localhost:3000/mascotas/buscar/" + valor)
  .then(res => res.json())
  .then(data => {

    tabla.innerHTML = "";

    if (data.length === 0) {
      tabla.innerHTML = "<tr><td colspan='5'>Sin resultados</td></tr>";
      return;
    }

    data.forEach(m => {
      tabla.innerHTML += `
        <tr>
          <td>${m.idMascota}</td>
          <td>${m.nombre}</td>
          <td>${m.cliente}</td>
          <td>${m.ultimaConsulta ? m.ultimaConsulta : "Sin consultas"}</td>
          <td>
            <button onclick="verExpediente(${m.idMascota})">🔍</button>
          </td>
        </tr>
      `;
    });

  });

}

// ================= VER EXPEDIENTE DE MASCOTA DESDE HISTORIAL =================
function limpiarHistorial() {

  // limpiar input
  document.getElementById("buscarMascota").value = "";

  // limpiar tabla
  document.getElementById("tablaHistorial").innerHTML = "";

}

// ================= MOSTRAR MASCOTAS INACTIVAS =================
function mostrarMascotasInactivas() {
  let tabla = document.getElementById("tablaHistorial");
  
  fetch("http://localhost:3000/mascotas/inactivas")
  .then(res => res.json())
  .then(data => {
    tabla.innerHTML = "";

    if (data.length === 0) {
      tabla.innerHTML = "<tr><td colspan='5'>No hay mascotas inactivas</td></tr>";
      return;
    }

    data.forEach(m => {
      tabla.innerHTML += `
        <tr style="background-color: #ffe0e0;">
          <td>${m.idMascota}</td>
          <td>${m.nombre}</td>
          <td>${m.cliente || "Sin cliente"}</td>
          <td><span style="color: #d32f2f;">❌ Inactiva</span></td>
          <td style="background-color: #fff3cd;">
            <button onclick="reactivarMascota(${m.idMascota})" style="background-color: #ffc107; color: black;">🔄 Reactivar</button>
          </td>
        </tr>
      `;
    });
  });
}

// ================= VER EXPEDIENTE DE MASCOTA DESDE HISTORIAL =================
function verExpediente(idMascota) {

  idMascotaActual = idMascota;

  mostrarSeccion("expediente");

  fetch("http://localhost:3000/expediente/" + idMascota)
  .then(res => res.json())
  .then(data => {

    console.log(data.diagnosticos);

    idConsultaActual = null; 

    let consultas = data.consultas;

    // ✅ TOMAR LA MÁS RECIENTE
    if (consultas.length > 0) {
    consultas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    idConsultaActual = consultas[0].idConsulta;
    console.log("Consulta actual correcta:", idConsultaActual);
  }

    
   if (!data.mascota) {
   alert("❌ Mascota no encontrada");
   return;
   }


    // ✅ DATOS GENERALES
    document.getElementById("datosGenerales").innerHTML = `
  <p><b>Mascota:</b> ${data.mascota.nombre}</p>
  <p><b>Sexo:</b> ${data.mascota.sexo || 'N/A'}</p>

  <p>
    <b>Edad:</b>
    <input id="edadValor" value="${data.mascota.edad_valor}" style="width:60px;">
    <select id="edadTipo">
      <option value="años" ${(data.mascota.edad_tipo || '').toLowerCase() === "años" ? "selected" : ""}>Años</option>
      <option value="meses" ${(data.mascota.edad_tipo || '').toLowerCase() === "meses" ? "selected" : ""}>Meses</option>
    </select>
  </p>

  <p>
    <b>Peso:</b>
    <input id="pesoMascota" value="${data.mascota.peso || ''}" style="width:80px;"> kg
  </p>

  <button onclick="guardarDatosMascota()">Guardar cambios</button>
`;

    // ✅ LISTA CONSULTAS
    let lista = document.getElementById("listaConsultas");
    lista.innerHTML = consultas.length === 0 
      ? "Sin consultas"
      : consultas.map(c => `<div>${c.fecha} - ${c.observaciones}</div>`).join("");

      let cont = document.getElementById("listaDiagnosticos");
      cont.innerHTML = "";
      if (!data.diagnosticos || data.diagnosticos.length === 0) {
  cont.innerHTML = "Sin diagnósticos";
} else {

  data.diagnosticos.forEach(d => {
    cont.innerHTML += `
      <div>
        📅 ${d.fecha} <br>
        📝 ${d.descripcion}
        <hr>
      </div>
    `;
  });


  // ✅ LISTA TRATAMIENTOS
  let contTrat = document.getElementById("listaTratamientos");

contTrat.innerHTML = "";

if (!data.tratamientos || data.tratamientos.length === 0) {
  contTrat.innerHTML = "Sin tratamientos";
} else {
  data.tratamientos.forEach(t => {
    contTrat.innerHTML += `
      <div>
        💊 ${t.medicamento}<br>
        📏 Dosis: ${t.dosis}<br>
        ⏳ Duración: ${t.duracion}
        <hr>
      </div>
    `;
  });
}

// ✅ LISTA VACUNAS
let contVacunas = document.getElementById("listaVacunas");
contVacunas.innerHTML = "";

if (!data.vacunas || data.vacunas.length === 0) {
  contVacunas.innerHTML = "Sin vacunas";
} else {
  data.vacunas.forEach(v => {
    contVacunas.innerHTML += `
      <div>
        💉 ${v.nombreVacuna}<br>
        📅 ${v.fechaAplicacion}
        <hr>
      </div>
    `;
  });
}

}

  });

}


// ================= GUARDAR DATOS DE MASCOTA DESDE EXPEDIENTE =================
function guardarDatosMascota() {

  let edad_valor = document.getElementById("edadValor").value;
  let edad_tipo = document.getElementById("edadTipo").value;
  let peso = document.getElementById("pesoMascota").value;

  fetch("http://localhost:3000/mascota/" + idMascotaActual, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ edad_valor, edad_tipo, peso })
  })
  .then(res => res.text())
  .then(msg => alert(msg));

}




// ================= GUARDAR VACUNA DE MASCOTA DESDE EXPEDIENTE =================
function guardarVacuna() {

  let nombreVacuna = document.getElementById("nombreVacuna").value;
  let fecha = document.getElementById("fechaVacuna").value;

  if (!nombreVacuna || !fecha) {
    alert("Completa los campos");
    return;
  }

  fetch("http://localhost:3000/vacuna", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      idMascota: idMascotaActual,
      nombreVacuna: nombreVacuna,
      fechaAplicacion: fecha
    })
  })
  .then(res => res.text())
  .then(msg => {
  alert(msg);

  // ✅ limpiar inputs
  document.getElementById("nombreVacuna").value = "";
  document.getElementById("fechaVacuna").value = "";

  // 🔥 RECARGAR EXPEDIENTE
  verExpediente(idMascotaActual);

});

}


// ================= GUARDAR DATOS DE MASCOTA DESDE EXPEDIENTE (VERSIÓN COMPLETA) =================
function guardarDatosMascota() {

  let edad_valor = document.getElementById("edadValor").value;
  let edad_tipo = document.getElementById("edadTipo").value;
  let peso = document.getElementById("pesoMascota").value;

  fetch("http://localhost:3000/mascota/" + idMascotaActual, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      edad_valor,
      edad_tipo,
      peso
    })
  })
  .then(res => res.text())
  .then(msg => {
  alert(msg);

  // 🔥 RECARGAR EXPEDIENTE
  verExpediente(idMascotaActual);
});

}


// ================= LIMPIAR EXPEDIENTE AL SALIR O CAMBIAR DE APARTADO =================
function limpiarExpediente() {

  // limpiar vacunas
  let v1 = document.getElementById("nombreVacuna");
  let v2 = document.getElementById("fechaVacuna");

  if (v1) v1.value = "";
  if (v2) v2.value = "";

  // limpiar datos visuales
  let datos = document.getElementById("datosGenerales");
  if (datos) datos.innerHTML = "";

  let consultas = document.getElementById("listaConsultas");
  if (consultas) consultas.innerHTML = "";

  let diagList = document.getElementById("listaDiagnosticos");
  if (diagList) diagList.innerHTML = "";

  let vacunas = document.getElementById("listaVacunas");
  if (vacunas) vacunas.innerHTML = "";

}


// ================= ACTUALIZAR CONTADOR DE CITAS EN DASHBOARD (AL AGENDAR NUEVA CITA) =================
// ✅ ACTUALIZAR CONTADORES DIRECTAMENTE DESDE MYSQL
function actualizarContadores() {
  
  // 1. Obtener conteo de Clientes reales
  fetch("http://localhost:3000/cliente")
    .then(res => res.json())
    .then(data => {
      const contClientes = document.getElementById("contador-clientes");
      if (contClientes) contClientes.innerText = data.length || 0;
    })
    .catch(err => console.error("Error al contar clientes:", err));

  // 2. Obtener conteo de Pacientes/Mascotas reales
  fetch("http://localhost:3000/pacientes")
    .then(res => res.json())
    .then(data => {
      const contPacientes = document.getElementById("contador-pacientes");
      if (contPacientes) contPacientes.innerText = data.length || 0;
    })
    .catch(err => console.error("Error al contar pacientes:", err));

  // 3. Obtener conteo de Citas reales (Filtrando las que siguen como pendientes)
  fetch("http://localhost:3000/citas")
    .then(res => res.json())
    .then(data => {
      const contCitas = document.getElementById("contador-citas");
      if (contCitas) {
        // Filtramos para que solo cuente las pendientes reales en pantalla
        const pendientes = data.filter(c => c.estado === 'pendiente' || !c.estado);
        contCitas.innerText = pendientes.length;
      }
    })
    .catch(err => console.error("Error al contar citas:", err));

  // 4. Obtener conteo de Consultas (Usando tu ruta /consultas/count de server.js)
  fetch("http://localhost:3000/consultas/count")
    .then(res => res.json())
    .then(data => {
      const contConsultas = document.getElementById("contador-consultas");
      if (contConsultas) contConsultas.innerText = data.total || 0;
    })
    .catch(err => console.error("Error al contar consultas:", err));
}


// ================= MOSTRAR FORMULARIOS DE LOGIN/REGISTRO =================
function mostrarRegistro() {
  document.getElementById("loginForm").classList.add("oculto");
  document.getElementById("registroForm").classList.remove("oculto");
}

function mostrarLogin() {
  document.getElementById("registroForm").classList.add("oculto");
  document.getElementById("loginForm").classList.remove("oculto");
}


// ================= REGISTRAR USUARIO =================
function eliminarCita(id) {

  if (!confirm("⚠️ ¿Eliminar esta cita?")) return;

  fetch(`http://localhost:3000/citas/${id}`, {
    method: "DELETE"
  })
  .then(res => res.json())
  .then(data => {

    if (!data.ok) {
      alert("❌ No se pudo eliminar");
      return;
    }

    alert("✅ Cita eliminada");

    // ✅ recargar tabla
    cargarTablasCitas();

    // ✅ actualizar contador
    actualizarCitasDashboard();

    // ✅ actualizar calendario
    if (typeof mostrarCalendario === "function") {
      let contenedor = document.getElementById("calendarioConsultas");
      if (contenedor) {
        contenedor.innerHTML = ""; // limpia
        mostrarCalendario(); // vuelve a dibujar
      }
    }

  })
  .catch(err => {
    console.error("Error:", err);
  });

}



// ================= GUARDAR RECETA =================
function guardarReceta() {

  let idCliente = document.getElementById("recetaCliente").value;
  let idMascota = document.getElementById("recetaMascota").value;
  let indicaciones = document.getElementById("recetaTratamiento").value;
  let medicamento = document.getElementById("medicamento").value;
  let dosis = document.getElementById("dosis").value;
  let duracion = document.getElementById("duracion").value;

if (!medicamento || !dosis || !duracion) {
  alert("❌ Completa los datos del tratamiento");
  return;
}


  fetch("http://localhost:3000/recetas", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      
    idCliente,
    idMascota,
    indicaciones,
    medicamento,
    dosis,
    duracion

    })
  })
  .then(res => res.text())
  .then(msg => {
    alert(msg);
  });

}


// ================= VALIDAR CLIENTE Y MASCOTA EN RECETA =================
function validarClienteReceta() {
  let id = document.getElementById("recetaCliente").value;

  fetch("http://localhost:3000/clientes/" + id)
  .then(res => res.json())
  .then(data => {
    if (data.length === 0) {
      alert("❌ Cliente no existe");
    }
  });
}

function validarMascotaReceta() {
  let id = document.getElementById("recetaMascota").value;

  fetch("http://localhost:3000/pacientes/" + id)
  .then(res => res.json())
  .then(data => {
    if (data.length === 0) {
      alert("❌ Mascota no existe");
    }
  });
}


// ================= GUARDAR PAGO =================
function guardarPago() {
    fetch("http://localhost:3000/consulta/ultima")
    .then(res => res.json())
    .then(data => {
        if (!data || !data.idConsulta) {
            alert("❌ No hay consultas registradas para procesar el pago");
            return;
        }

        let idConsulta = data.idConsulta;
        
        // Limpiamos el monto de forma más segura
        let totalTexto = document.getElementById("resultadoPago").innerText;
        let monto = parseFloat(totalTexto.replace(/[^0-9.]/g, "")); 
        
        let metodoPago = document.getElementById("metodoPago").value;

        if (!metodoPago || isNaN(monto) || monto <= 0) {
            alert("❌ Verifica los datos del pago y el método");
            return;
        }

        fetch("http://localhost:3000/pagos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                idConsulta: idConsulta, // Asegúrate de que tu server espera idCita o idConsulta
                monto: monto,
                metodoPago: metodoPago
            })
        })
        .then(res => res.json()) // Cambiamos a .json() para manejar mejor la respuesta
        .then(data => {
            if (data.ok) {
                alert(data.mensaje);
                // Pasamos el ID del pago generado para que el ticket sea oficial
                generarTicket(data.idPago, monto); 
            } else {
                alert("Error: " + data.mensaje);
            }
        })
        .catch(err => console.error("Error al guardar pago:", err));
    });
}


function cargarVeterinariosEnSelect() {
    fetch("http://localhost:3000/veterinarios/lista")
    .then(res => res.json())
    .then(data => {
        const select = document.getElementById("selectVeterinario");
        // Limpiamos opciones previas
        select.innerHTML = '<option value="">Seleccione un veterinario...</option>';
        
        data.forEach(vet => {
            const option = document.createElement("option");
            option.value = vet.idVeterinario; // El valor real para la BD
            option.text = vet.nombre;         // Lo que el usuario ve
            select.appendChild(option);
        });
    })
    .catch(err => console.error("Error al cargar veterinarios:", err));
}


// ================= CARGAR VETERINARIOS EN SELECT DE CITAS =================
function registrarVeterinario() {
    const datos = {
        nombre: document.getElementById("nombreVet").value,
        especialidad: document.getElementById("especialidadVet").value,
        telefono: document.getElementById("telefonoVet").value,
        cedula: document.getElementById("cedulaVet").value
    };

    fetch("http://localhost:3000/veterinario/registrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    })
    .then(res => res.text())
    .then(data => alert(data))
    .catch(err => console.error("Error:", err));
}


// ================= AGREGAR CITA DESDE CALENDARIO =================
function agregarCita(fecha) {
  fechaSeleccionada = fecha; 
  document.getElementById("formCita").classList.remove("oculto");
}


// ================= MOSTRAR U OCULTAR CAMPO DE DIRECCIÓN EN CITAS =================
let tipoSelect = document.getElementById("tipo");

if (tipoSelect) {
  tipoSelect.addEventListener("change", function() {
    let tipo = this.value;
    let direccion = document.getElementById("direccionCita");
    let label = document.getElementById("labelDireccion");

    if (tipo === "domicilio") {
      direccion.classList.remove("oculto");
      label.classList.remove("oculto");
    } else {
      direccion.classList.add("oculto");
      label.classList.add("oculto");
      direccion.value = "Consultorio";
    }
  });
}



// ================= GUARDAR CITA DESDE CALENDARIO =================
function guardarCita() {

  let idCliente = document.getElementById("idCliente").value;

  // 🔍 VALIDAR CLIENTE PRIMERO
  fetch("http://localhost:3000/cliente/" + idCliente)
  .then(res => res.json())
  .then(cliente => {

    if (cliente.activo == 0) {
      alert("❌ Cliente inactivo. No se puede agendar cita");
      return; // ❗ aquí SÍ detiene porque no hay nada más dentro
    }

    // ✅ TODO el resto DEL CÓDIGO VA AQUÍ DENTRO

    let tipo = document.getElementById("tipo").value;
    let nombreCliente = document.getElementById("nombreCliente").value;
    let idMascota = document.getElementById("idMascota").value;
    let nombreMascota = document.getElementById("nombreMascota").value;
    let hora = document.getElementById("hora").value;
    let motivo = document.getElementById("motivo").value;
    let direccion = document.getElementById("direccionCita").value;

    // ✅ VALIDACIONES
    if (!tipo) {
      alert("❌ Debes seleccionar tipo");
      return;
    }

    if (!idCliente || isNaN(idCliente)) {
      alert("❌ ID cliente inválido");
      return;
    }

    if (!nombreCliente || nombreCliente.length < 2) {
      alert("❌ Nombre cliente inválido");
      return;
    }

    if (!idMascota || isNaN(idMascota)) {
      alert("❌ ID mascota inválido");
      return;
    }

    if (!nombreMascota || nombreMascota.length < 2) {
      alert("❌ Nombre mascota inválido");
      return;
    }

    if (!motivo) {
      alert("❌ Debes ingresar motivo");
      return;
    }

    if (tipo === "domicilio" && !direccion) {
      alert("❌ Debes ingresar dirección");
      return;
    }

    if (tipo === "local") {
      direccion = "Consultorio";
    }

    let horaDB = convertirHora(hora);
    if (!horaDB) return;

    // ✅ VALIDAR DATOS
    fetch("http://localhost:3000/validarDatosCita", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        idCliente,
        nombreCliente,
        idMascota,
        nombreMascota
      })
    })
    .then(res => res.json())
    .then(data => {

      if (!data.ok) {
        alert("❌ " + data.mensaje);
        return;
      }

      // ✅ GUARDAR
      fetch("http://localhost:3000/citas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          idCliente,
          nombreCliente,
          idMascota,
          nombreMascota,
          fecha: fechaSeleccionada,
          hora: horaDB,
          motivo,
          tipo,
          direccion
        })
      })
      .then(res => res.text())
      .then(msg => {
        alert(msg);
        mostrarCalendario();
        actualizarContadoresDashboard();
      });

    });

  });

}



// ================= FUNCION PARA CONVERTIR HORA 12H A 24H =================
function convertirHora(hora) {

  if (!hora.toLowerCase().includes("am") && !hora.toLowerCase().includes("pm")) {
    alert("❌ Debes escribir la hora con AM o PM (ej: 10:30 AM)");
    return null;
  }

  let [time, meridian] = hora.split(" ");
  let [h, m] = time.split(":");

  if (!h || !m) {
    alert("❌ Formato de hora inválido (usa 10:30 AM)");
    return null;
  }

  h = parseInt(h);

  if (meridian.toLowerCase() === "pm" && h !== 12) h += 12;
  if (meridian.toLowerCase() === "am" && h === 12) h = 0;

  return `${h.toString().padStart(2, '0')}:${m}:00`;
}


// ================= COMPLETAR CITA =================
// ✅ FUNCIÓN CORREGIDA PARA COMPLETAR CITA EN EL SERVIDOR
// ✅ COMPLETAR CITA Y CREAR CONSULTA EN EL HISTORIAL
function completarCita(idCita) {
    // 1. Buscamos primero los datos básicos de la cita para saber qué mascota es
    fetch(`http://localhost:3000/citas`)
    .then(res => res.json())
    .then(citas => {
        const cita = citas.find(c => c.idCita == idCita);
        if (!cita) return alert("❌ Cita no encontrada");

        // 2. Pedimos los datos clínicos obligatorios para la Consulta e Historial
        let idVeterinario = parseInt(prompt("ID del Veterinario:", "1"));

        if (!idVeterinario || isNaN(idVeterinario)) {
          alert("ID inválido");
          return;
        }

        let observaciones = prompt("Escribe las Observaciones médicas:");
        if (!observaciones) return;

        let diagnosticoInput = prompt("Escribe el Diagnóstico final:");
        if (!diagnosticoInput) return;

        // 3. Enviamos toda la información al backend
        fetch(`http://localhost:3000/citas/${idCita}/completar`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                idMascota: cita.idMascota,
                idVeterinario: idVeterinario,
                observaciones: observaciones,
                diagnostico: diagnosticoInput,
                fecha: new Date().toISOString().split('T')[0] // Fecha de hoy
            })
        })
        .then(res => res.text())
        .then(msg => {
            alert(msg);
            // Recargamos las tablas y contadores para ver los cambios reflejados
            if (typeof cargarTablasCitas === "function") cargarTablasCitas();
            if (typeof actualizarContadores === "function") actualizarContadores();
        });
    })
    .catch(err => console.error("Error al completar cita:", err));
}


// Ejecutar el conteo apenas cargue la página
document.addEventListener("DOMContentLoaded", () => {
    if (typeof actualizarContadores === "function") {
        actualizarContadores();
    }
});


// ================= ACTUALIZAR CONTADOR DE CITAS EN DASHBOARD (AL ELIMINAR CITA) =================
function actualizarCitasDashboard() {

  fetch("http://localhost:3000/citas")
    .then(res => res.json())
    .then(data => {

      let total = document.getElementById("totalCitas");
      if (!total) return;

      let pendientes = data.filter(c => c.estado !== "completada");

      total.innerText = pendientes.length;

    });

}


function registrarUsuario() {
    // 1. Lee los cuadros de texto de tu index.html
    let usuarioReg = document.getElementById("nuevoUsuario").value.trim();
    let passwordReg = document.getElementById("nuevoPassword").value.trim();
    let msgRegistro = document.getElementById("msgRegistro"); 

    if (!usuarioReg || !passwordReg) {
        msgRegistro.style.color = "#e74c3c";
        msgRegistro.innerText = "⚠️ Por favor, llena todos los campos.";
        return;
    }

    // 2. Se los mandamos limpios al servidor
    fetch("http://localhost:3000/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario: usuarioReg, password: passwordReg })
    })
    .then(res => res.json())
    .then(data => {
        if (data.ok) {
            msgRegistro.style.color = "#2ecc71";
            msgRegistro.innerText = "✅ " + data.mensaje;
            
            // Limpia los cuadros de texto
            document.getElementById("nuevoUsuario").value = "";
            document.getElementById("nuevoPassword").value = "";
            
            setTimeout(() => {
                mostrarLogin();
                msgRegistro.innerText = "";
            }, 2000);
        } else {
            msgRegistro.style.color = "#e74c3c";
            msgRegistro.innerText = "❌ " + data.mensaje;
        }
    })
    .catch(err => {
        console.error("Error en registro:", err);
        msgRegistro.style.color = "#e74c3c";
        msgRegistro.innerText = "❌ Error al conectar con el servidor.";
    });
}