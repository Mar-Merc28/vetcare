const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// ✅ CONEXIÓN A MYSQL
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "admin123",
    database: "veterinaria", // 👈 Con la V mayúscula igual que en Workbench
    port: 3306
});


db.connect((err) => {
  if (err) {
    console.log("❌ Error al conectar:", err);
  } else {
    console.log("✅ Conectado a MySQL");
  }
});

// ✅ PRUEBA
app.get("/", (req, res) => {
  res.send("Servidor funcionando ✅");
});

// ✅ RUTA PARA COMPLETAR CITA
app.put("/citas/:id/completar", (req, res) => {
  const idCita = req.params.id;
  db.query(
    "UPDATE cita SET estado = 'completado' WHERE idCita = ?",
    [idCita],
    (err) => {
      if (err) {
        console.log(err);
        return res.send("❌ Error al actualizar el estado de la cita");
      }
      res.send("✅ Cita completada correctamente");
    }
  );
});

// ✅ RUTA SÚPER LOGICA: COMPLETA CITA -> CREA CONSULTA -> CREA DIAGNÓSTICO
app.post("/citas/:id/completar", (req, res) => {
  const idCita = req.params.id;
  const { idMascota, idVeterinario, observaciones, diagnostico, fecha } = req.body;

  // ✅ 1. ACTUALIZAR ESTADO (SOLO UNA VEZ Y BIEN)
  db.query(
    "UPDATE cita SET estado = 'completada' WHERE idCita = ?",
    [idCita],
    (err) => {
      if (err) {
        console.log(err);
        return res.send("❌ Error al actualizar la cita");
      }

      // ✅ 2. CREAR CONSULTA
      const queryConsulta = `
        INSERT INTO consulta (idVeterinario, idMascota, idCita, fecha, observaciones)
        VALUES (?, ?, ?, ?, ?)
      `;

      db.query(queryConsulta, [idVeterinario, idMascota, idCita, fecha, observaciones], (err, result) => {
        if (err) {
          console.log(err);
          return res.send("❌ Error al registrar la consulta");
        }

        const nuevoIdConsulta = result.insertId;

        // ✅ 3. CREAR DIAGNÓSTICO
        const queryDiagnostico = `
          INSERT INTO diagnostico (idConsulta, descripcion, fecha)
          VALUES (?, ?, ?)
        `;

        db.query(queryDiagnostico, [nuevoIdConsulta, diagnostico, fecha], (err) => {
          if (err) {
            console.log(err);
            return res.send("❌ Error al registrar diagnóstico");
          }

          // ✅ SOLO UNA RESPUESTA FINAL
          res.send("✅ Cita completada correctamente");
        });
      });
    }
  );
});



// ✅ INICIAR SERVIDOR
app.listen(3000, () => {
  console.log("🔥 Servidor corriendo en http://localhost:3000");
});


// ==================== LOGIN CON TUS CAMPOS REALES ====================
app.post("/login", (req, res) => {
    const usr = req.body.usuario;
    const pass = req.body.password;

    if (!usr || !pass) {
        return res.json({ ok: false, mensaje: "Por favor, llena todos los campos." });
    }

    db.query(
        "SELECT * FROM USUARIO WHERE nombreUsuario = ? AND password_hash = ?",
        [usr, pass],
        (err, results) => {
            if (err) {
                console.error("Error en el login:", err);
                return res.json({ ok: false, mensaje: "Error interno del servidor." });
            }

            if (results.length > 0) {
                res.json({ ok: true, mensaje: "¡Inicio de sesión correcto!" });
            } else {
                res.json({ ok: false, mensaje: "Usuario o contraseña incorrectos." });
            }
        }
    );
});

// ==================== REGISTRO CON TUS CAMPOS REALES ====================
app.post("/registro", (req, res) => {
    const usr = req.body.usuario;
    const pass = req.body.password;

    if (!usr || !pass) {
        return res.json({ ok: false, mensaje: "Todos los campos son obligatorios." });
    }

    db.query(
        "INSERT INTO USUARIO (nombreUsuario, password_hash) VALUES (?, ?)",
        [usr, pass],
        (err, result) => {
            if (err) {
                console.error("Error al registrar usuario:", err);
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.json({ ok: false, mensaje: "Ese nombre de usuario ya existe." });
                }
                return res.json({ ok: false, mensaje: "Error al guardar en la base de datos." });
            }
            res.json({ ok: true, mensaje: "Usuario creado exitosamente." });
        }
    );
});

// ==================== FASE 1: CLIENTES (ALTAS) ====================
app.post("/cliente", (req, res) => {
  // 1. Recibimos con la C mayúscula tal como lo manda tu script.js
  const { nombreCliente, telefonoCliente, direccionCliente } = req.body;

  // 2. Corregido: El "if" ahora también usa las C mayúsculas
  if (!nombreCliente || !telefonoCliente || !direccionCliente) {
    return res.send("❌ Faltan datos");
  }

  // 3. Primero validamos si el teléfono ya existe
  const sqlCheck = "SELECT * FROM cliente WHERE telefono = ?";
  db.query(sqlCheck, [telefonoCliente], (errCheck, resultCheck) => {
    if (errCheck) {
      console.log("Error al verificar duplicado:", errCheck);
      return res.send("❌ Error al procesar la solicitud");
    }

    if (resultCheck.length > 0) {
      return res.send("⚠️ Este número de teléfono ya está registrado. Rectifique los datos.");
    }

    // 4. Si no está repetido, insertamos usando las variables con C mayúscula
    const sqlInsert = "INSERT INTO cliente (nombre, telefono, direccion) VALUES (?, ?, ?)";
    db.query(sqlInsert, [nombreCliente, telefonoCliente, direccionCliente], (errInsert) => {
      if (errInsert) {
        console.log("Error al insertar cliente:", errInsert);
        return res.send("❌ Error al guardar cliente");
      }
      res.send("✅ Cliente registrado correctamente");
    });
  });
});


// ✅ 2. ENDPOINT DE CONTADORES CORREGIDO (Para evitar que se caiga el servidor)
app.get("/api/contadores", (req, res) => {
  const qClientes = "SELECT COUNT(*) AS total FROM cliente";
  const qMascotas = "SELECT COUNT(*) AS total FROM mascota";
  const qCitas = "SELECT COUNT(*) AS total FROM cita WHERE estado != 'completado'";

  db.query(qClientes, (errClientes, resClientes) => {
    if (errClientes) {
      console.log("Error clientes:", errClientes);
      return res.json({ clientes: 0, mascotas: 0, citas: 0 });
    }

    db.query(qMascotas, (errMascotas, resMascotas) => {
      if (errMascotas) {
        console.log("Error mascotas:", errMascotas);
        return res.json({ clientes: resClientes[0].total, mascotas: 0, citas: 0 });
      }

      db.query(qCitas, (errCitas, resCitas) => {
        if (errCitas) {
          console.log("Error citas:", errCitas);
          return res.json({ clientes: resClientes[0].total, mascotas: resMascotas[0].total, citas: 0 });
        }

        // Si todo va bien, mandamos las tres cuentas correctas
        res.json({
          clientes: resClientes[0].total,
          mascotas: resMascotas[0].total,
          citas: resCitas[0].total
        });
      });
    });
  });
});


// ==================== FASE 1: CONTADOR DE CLIENTES ====================
app.get("/cliente/count", (req, res) => {
  const query = "SELECT COUNT(*) AS total FROM CLIENTE";
  db.query(query, (err, result) => {
    if (err) {
      console.error("Error al contar clientes:", err);
      return res.status(500).json({ total: 0 });
    }
    res.json(result[0]); // Devuelve { total: X }
  });
});





// ✅ OBTENER TODOS LOS CLIENTES
app.get("/cliente", (req, res) => {
  const nom = req.query.nombre;
  if (!nom) {
    return res.json([]);
  }
  db.query("SELECT * FROM CLIENTE WHERE nombre LIKE ?", ["%" + nom + "%"], (err, result) => {
    if (err) {
      console.log("❌ Error en el buscador:", err);
      // Corregido: Mandamos un arreglo vacío en lugar de usar .status() para que NO se caiga el servidor
      return res.json([]); 
    }
    res.json(result);
  });
});



// ✅ BUSCAR CLIENTE POR ID O NOMBRE
app.get("/cliente/buscar/:valor", (req, res) => {

  const valor = req.params.valor;

  db.query(
    "SELECT * FROM cliente WHERE idCliente = ? OR nombre LIKE ?",
    [valor, "%" + valor + "%"],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send([]);
      }
      res.json(result);
    }
  );

});


// ✅ OBTENER TODOS LOS CLIENTES (LISTA DE CLIENTES)
app.get("/cliente/:id", (req, res) => {

  const id = req.params.id;

  db.query(
    "SELECT * FROM cliente WHERE idCliente = ?",
    [id],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send([]);
      }
      res.json(result);
    }
  );

});


app.delete("/cliente/:id", (req, res) => {

  const id = req.params.id;

  // 🔍 verificar si tiene mascotas
  db.query(
    "SELECT COUNT(*) AS total FROM mascota WHERE idCliente = ?",
    [id],
    (err, result) => {

      if (err) {
        console.log(err);
        return res.send("❌ Error al verificar cliente");
      }

      let tieneMascotas = result[0].total > 0;

      // ✅ CASO 1: SIN mascotas → eliminar completamente
      if (!tieneMascotas) {

        db.query(
          "DELETE FROM cliente WHERE idCliente = ?",
          [id],
          (err) => {
            if (err) {
              console.log(err);
              return res.send("❌ Error al eliminar cliente");
            }

            return res.send("✅ Cliente eliminado permanentemente");
          }
        );

      }

      // ✅ CASO 2: CON mascotas → marcar inactivo
      else {

        db.query(
          "UPDATE cliente SET activo = 0 WHERE idCliente = ?",
          [id],
          (err) => {
            if (err) {
              console.log(err);
              return res.send("❌ Error al desactivar cliente");
            }

            return res.send("⚠️ Cliente con historial: marcado como inactivo");
          }
        );

      }

    }
  );

});


//===============ELIMINAR PACIENTE=============================
app.delete("/paciente/eliminar/:id", (req, res) => {
    const id = req.params.id;

    // 🔍 Verificar si tiene historial (consultas, citas, vacunas)
    db.query(
        "SELECT COUNT(*) AS total FROM consulta WHERE idMascota = ?",
        [id],
        (err, consultas) => {
            if (err) {
                console.error(err);
                return res.status(500).send("❌ Error al verificar historial");
            }

            let tieneHistorial = consultas[0].total > 0;

            // ✅ CASO 1: SIN historial → eliminar completamente
            if (!tieneHistorial) {
                // Solo hay que eliminar citas y vacunas (sin consultas)
                db.query("DELETE FROM cita WHERE idMascota = ?", [id], (err) => {
                    if (err) console.error("Error eliminando citas:", err);
                });

                db.query("DELETE FROM vacuna WHERE idMascota = ?", [id], (err) => {
                    if (err) console.error("Error eliminando vacunas:", err);
                });

                db.query("DELETE FROM mascota WHERE idMascota = ?", [id], (err, result) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).send("❌ Error al eliminar la mascota");
                    }
                    if (result.affectedRows === 0) {
                        return res.status(404).send("❌ Mascota no encontrada");
                    }
                    return res.send("✅ Mascota eliminada permanentemente");
                });
            }

            // ✅ CASO 2: CON historial → marcar inactivo
            else {
                db.query(
                    "UPDATE mascota SET activo = 0 WHERE idMascota = ?",
                    [id],
                    (err) => {
                        if (err) {
                            console.error(err);
                            return res.status(500).send("❌ Error al desactivar mascota");
                        }
                        return res.send("⚠️ Mascota con historial: marcada como inactiva");
                    }
                );
            }
        }
    );
});


// ================= RUTAS PARA MODIFICAR CLIENTE =================
// 1. Obtener los datos de un cliente específico por su ID para cargarlos en el formulario
app.get("/clientes/modificar/buscar/:id", (req, res) => {
  const idCliente = req.params.id;
  db.query(
    "SELECT idCliente, nombre, telefono, direccion FROM cliente WHERE idCliente = ?",
    [idCliente],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).send("❌ Error en el servidor al buscar cliente");
      }
      res.json(result);
    }
  );
});

// 2. Guardar los cambios actualizados del cliente
app.put("/clientes/actualizar/:id", (req, res) => {
  const idCliente = req.params.id;
  const { nombre, telefono, direccion } = req.body;

  if (!nombre || !telefono || !direccion) {
    return res.send("❌ Faltan datos obligatorios");
  }

  db.query(
    "UPDATE cliente SET nombre = ?, telefono = ?, direccion = ? WHERE idCliente = ?",
    [nombre, telefono, direccion, idCliente],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send("❌ Error al actualizar el cliente en la base de datos");
      }
      res.send("✅ Cliente actualizado correctamente");
    }
  );
});


// ✅ OBTENER PACIENTES
app.get("/pacientes", (req, res) => {
  db.query("SELECT * FROM mascota WHERE activo = 1 ORDER BY nombre", (err, result) => {
    if (err) {
      console.log(err);
      return res.send([]);
    }
    res.json(result);
  });
});


// ✅ BUSCAR PACIENTES POR ID O NOMBRE
app.get("/pacientes/consulta", (req, res) => {
  const criterio = req.query.criterio;

  // Usamos LIKE para buscar nombres parecidos y comparación para el ID
  const sqlSelect = `
    SELECT idMascota, idCliente, nombre, especie, raza, edad_valor, edad_tipo, peso, sexo 
    FROM mascota 
    WHERE idMascota = ? OR nombre LIKE ?`;

  // El criterio para LIKE debe llevar % para buscar coincidencias parciales
  db.query(sqlSelect, [criterio, `%${criterio}%`], (err, results) => {
    if (err) {
      console.error("❌ Error al consultar pacientes:", err);
      return res.status(500).send("Error en el servidor");
    }
    res.json(results);
  });
});


// ✅ ACTUALIZAR PACIENTE
app.put("/pacientes/:id", (req, res) => {
  const id = req.params.id;
  const { idCliente, nombre, especie, raza, edad_valor, edad_tipo, peso, sexo } = req.body;

  db.query(
    "UPDATE mascota SET idCliente=?, nombre=?, especie=?, raza=?, edad_valor=?, edad_tipo=?, peso=?, sexo=? WHERE idMascota=?",
    [idCliente, nombre, especie, raza, edad_valor, edad_tipo, peso, sexo, id],
    (err) => {
      if (err) {
        console.log(err);
        return res.send("❌ Error al actualizar paciente");
      }
      res.send("✅ Paciente actualizado correctamente");
    }
  );
});

// ✅ BUSCAR PACIENTE PARA ELIMINAR
app.get("/pacientes/:id", (req, res) => {
  const id = req.params.id;

  db.query("SELECT * FROM mascota WHERE idMascota = ?", [id], (err, result) => {
    if (err) {
      console.log(err);
      return res.send([]);
    }
    res.json(result);
  });
});


// ✅ GUARDAR CITA
app.post("/citas", (req, res) => {
  const { idMascota, idCliente, fecha, hora, motivo, tipo, direccion } = req.body;

  // 1. Verificación rápida de que los IDs y los datos de tiempo existan
  if (!idMascota || !idCliente || !fecha || !hora) {
    return res.send("❌ Faltan datos obligatorios para agendar la cita (Mascota, Cliente, Fecha u Hora).");
  }

  // 2. Verificar si el cliente existe en la base de datos
  db.query("SELECT * FROM cliente WHERE idCliente = ?", [idCliente], (err, cliente) => {
    if (err) {
      console.log(err);
      return res.send("❌ Error al verificar el cliente");
    }

    if (cliente.length === 0) {
      return res.send("❌ El ID de Cliente proporcionado no existe");
    }

    // ✅ VALIDAR SI ESTÁ ACTIVO
  if (cliente[0].activo == 0) {
    return res.send("❌ Cliente inactivo. No se puede agendar cita");
  }


    // 3. Verificar si la mascota existe
    db.query("SELECT * FROM mascota WHERE idMascota = ?", [idMascota], (err, mascota) => {
      if (err) {
        console.log(err);
        return res.send("❌ Error al verificar la mascota");
      }

      if (mascota.length === 0) {
        return res.send("❌ El ID de Mascota proporcionado no existe");
      }

      // 4. Verificar si la mascota realmente le pertenece a ese cliente
      if (mascota[0].idCliente != idCliente) {
        return res.send("❌ Error: La mascota seleccionada no pertenece al cliente especificado.");
      }

      // 5. Si todo está perfecto, guardamos en la base de datos
      const queryInsert = "INSERT INTO cita (idMascota, idCliente, fecha, hora, motivo, tipo, direccion) VALUES (?, ?, ?, ?, ?, ?, ?)";
      
      db.query(
        queryInsert,
        [idMascota, idCliente, fecha, hora, motivo, tipo, direccion],
        (err) => {
          if (err) {
            console.log("Error al insertar cita en MySQL:", err);
            return res.send("❌ Error al guardar la cita en la base de datos");
          }

          res.send("✅ Cita guardada con éxito");
        }
      );
    });
  });
});



// ✅ NUEVA RUTA PARA OBTENER TODAS LAS CITAS (SOLUCIONA EL CANNOT GET)
app.get("/citas", (req, res) => {
  db.query(
    "SELECT * FROM cita ORDER BY fecha ASC, hora ASC",
    (err, result) => {
      if (err) {
        console.error(err);
        return res.json([]);
      }
      res.json(result);
    }
  );
});


// ✅ VALIDAR CITA (verificar que la mascota exista y pertenezca al cliente)
app.post("/validarCita", (req, res) => {

  const { idCliente, idMascota, nombreCliente, nombreMascota } = req.body;

  // ✅ validar cliente
  db.query("SELECT * FROM cliente WHERE idCliente=?", [idCliente], (err, cliente) => {

    if (cliente.length === 0) {
      return res.json({ ok:false, mensaje:"❌ Cliente no existe" });
    }

    if (cliente[0].nombre !== nombreCliente) {
      return res.json({ ok:false, mensaje:"❌ El nombre del cliente no coincide con el ID" });
    }

    // ✅ validar mascota
    db.query("SELECT * FROM mascota WHERE idMascota=?", [idMascota], (err, mascota) => {

      if (mascota.length === 0) {
        return res.json({ ok:false, mensaje:"❌ Mascota no existe" });
      }

      if (mascota[0].nombre !== nombreMascota) {
        return res.json({ ok:false, mensaje:"❌ El nombre de la mascota no coincide con el ID" });
      }

      // ✅ validar relación
      if (mascota[0].idCliente != idCliente) {
        return res.json({ ok:false, mensaje:"❌ La mascota no pertenece a ese cliente" });
      }

      res.json({ ok:true });

    });

  });

});


app.post("/validarDatosCita", (req, res) => {
  const { idCliente, nombreCliente, idMascota, nombreMascota } = req.body;

  // ✅ validar cliente
  const queryCliente = "SELECT * FROM cliente WHERE idCliente = ?";

  db.query(queryCliente, [idCliente], (err, cliente) => {
    if (err) return res.json({ ok: false, mensaje: "Error cliente" });

    if (cliente.length === 0) {
      return res.json({ ok: false, mensaje: "Cliente no existe" });
    }

    if (cliente[0].nombre !== nombreCliente) {
      return res.json({ ok: false, mensaje: "Nombre cliente no coincide" });
    }

    // ✅ validar mascota
    const queryMascota = "SELECT * FROM mascota WHERE idMascota = ?";

    db.query(queryMascota, [idMascota], (err, mascota) => {
      if (err) return res.json({ ok: false, mensaje: "Error mascota" });

      if (mascota.length === 0) {
        return res.json({ ok: false, mensaje: "Mascota no existe" });
      }

      if (mascota[0].nombre !== nombreMascota) {
        return res.json({ ok: false, mensaje: "Nombre mascota no coincide" });
      }

      // ✅ validar relación cliente-mascota
      if (mascota[0].idCliente != idCliente) {
        return res.json({ ok: false, mensaje: "La mascota no pertenece a ese cliente" });
      }

      // ✅ TODO OK
      res.json({ ok: true });
    });
  });
});


// ================= NUEVA RUTA PARA CONTAR CITAS =================
// ✅ SOLUCIÓN EN SERVER.JS PARA PASAR EL LOGIN SIN ERRORES
app.get("/citas/count", (req, res) => {
  // Cambia 'estado' por 'Estado' en esta línea de tu server.js
db.query("SELECT COUNT(*) AS total FROM cita WHERE Estado = 'pendiente'", (err, result) => {
    if (err) {
      console.log("Error ocultado para permitir el login:", err);
      return res.json({ total: 0 }); // Si falla, devuelve 0 pero NO rompe el login
    }
    res.json(result[0]); // Devuelve el conteo general de la tabla cita
  });
});


//================= OBTENER HISTORIAL DE CONSULTAS =================
app.get("/historial", (req, res) => {

  db.query(`
    SELECT 
      c.idConsulta,
      c.fecha,
      c.observaciones,
      m.nombre AS mascota,
      cl.nombre AS cliente,
      t.medicamento,
      t.dosis,
      t.duracion
    FROM consulta c
    JOIN mascota m ON c.idMascota = m.idMascota
    JOIN cliente cl ON m.idCliente = cl.idCliente
    LEFT JOIN tratamiento t ON t.idConsulta = c.idConsulta
    ORDER BY c.fecha DESC
  `, (err, result) => {

    if (err) {
      console.log(err);
      return res.send([]);
    }

    res.json(result);
  });

});


// ================= RUTAS PARA VETERINARIOS =================
app.post("/veterinario/registrar", (req, res) => {

  const { nombre, especialidad, telefono, cedulaProfesional } = req.body;

  db.query(
    "INSERT INTO veterinario (nombre, especialidad, telefono, cedulaProfesional) VALUES (?, ?, ?, ?)",
    [nombre, especialidad, telefono, cedulaProfesional],
    (err, result) => {

      if (err) {
        console.error(err);
        return res.status(500).json({
          ok: false,
          mensaje: "❌ Error al registrar veterinario"
        });
      }

      res.json({
        ok: true,
        mensaje: "✅ Veterinario registrado"
      });

    }
  );

});


// ================= RUTAS PARA VETERINARIOS =================
app.get("/veterinario/buscar/:termino", (req, res) => {

  const termino = req.params.termino;

  db.query(
    "SELECT * FROM veterinario WHERE idVeterinario = ? OR nombre LIKE ?",
    [termino, "%" + termino + "%"],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send([]);
      }
      res.json(result);
    }
  );

});


// ✅ MODIFICAR VETERINARIO
// 1. Obtener los datos de un veterinario específico por su ID para cargarlos en el formulario
app.get("/veterinario/modificar/buscar/:id", (req, res) => {
  const idVeterinario = req.params.id;
  db.query(
    "SELECT idVeterinario, nombre, telefono, especialidad, cedulaProfesional FROM veterinario WHERE idVeterinario = ?",
    [idVeterinario],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).send("❌ Error en el servidor al buscar veterinario");
      }
      res.json(result);
    }
  );
});

// 2. Guardar los cambios actualizados del veterinario
app.put("/veterinario/actualizar/:id", (req, res) => {
  const idVeterinario = req.params.id;
  const { nombre, especialidad, telefono, cedulaProfesional } = req.body;
  

  if (!nombre || !especialidad || !telefono || !cedulaProfesional) {
   return res.json({
  ok: false,
  mensaje: "❌ Faltan datos obligatorios"
  });
  }

  db.query(
    "UPDATE veterinario SET nombre = ?, especialidad = ?, telefono = ?, cedulaProfesional = ? WHERE idVeterinario = ?",
    [nombre, especialidad, telefono, cedulaProfesional, idVeterinario],
    (err, result) => {
      if (err) {
        console.log(err);
      return res.json({
        ok: false,
        mensaje: "❌ Error al actualizar el veterinario en la base de datos"
      });
      }
      res.json({
      ok: true,
      mensaje: "✅ Veterinario actualizado correctamente"
    });

    }
  );
});



// ✅ ELIMINAR VETERINARIO
app.delete("/veterinarios/:id", (req, res) => {

  const id = req.params.id;

  db.query(
    "UPDATE veterinario SET activo = 0 WHERE idVeterinario = ?",
    [id],
    (err) => {

      if (err) {
        console.log(err);
        return res.json({
          ok: false,
          mensaje: "❌ Error al eliminar"
        });
      }

    res.json({
      ok: true,
      mensaje: "✅ Veterinario eliminado"
    });
    }
  );

});


// ✅ RUTA PARA LISTAR VETERINARIOS (Para la tabla y el menú)
app.get("/veterinarios", (req, res) => {
    db.query("SELECT idVeterinario, nombre, especialidad, telefono, cedulaProfesional FROM veterinario WHERE activo = 1", (err, results) => {
        if (err) return res.status(500).json({ error: "Error en BD" });
        res.json(results);
    });
});

// ✅ RUTA PARA LISTAR VETERINARIOS EN EL SELECT
app.get("/veterinarios/lista", (req, res) => {
    db.query("SELECT idVeterinario, nombre FROM veterinario WHERE activo = 1", (err, results) => {
        if (err) return res.status(500).json({ error: "Error en BD" });
        res.json(results);
    });
});

// ✅ RUTA PARA OBTENER LOS DATOS DE UN VETERINARIO POR SU ID (Para cargar el formulario de modificación)
app.get("/veterinarios/:id", (req, res) => {

  const id = req.params.id;

  db.query("SELECT * FROM veterinario WHERE idVeterinario = ? AND activo = 1", [id], (err, result) => {

    if (err) {
      console.error(err);
      return res.json(null);
    }

    if (result.length === 0) {
      return res.json(null);
    }

    res.json(result[0]);

  });

});


// ✅ BUSCAR MASCOTA POR ID O NOMBRE (HISTORIAL)
app.get("/mascotas/buscar/:valor", (req, res) => {

  const valor = req.params.valor;

  db.query(`
    SELECT m.idMascota, m.nombre, c.nombre AS cliente,
           (SELECT MAX(fecha) FROM consulta WHERE idMascota = m.idMascota) AS ultimaConsulta
    FROM mascota m
    JOIN cliente c ON m.idCliente = c.idCliente
    WHERE (m.idMascota = ? OR m.nombre LIKE ?) AND m.activo = 1
  `, [valor, "%" + valor + "%"], (err, result) => {

    if (err) {
      console.log(err);
      return res.send([]);
    }

    res.json(result);

  });

});



// ✅ AGREGAR VACUNA DESDE EXPEDIENTE (HISTORIAL)
app.post("/vacuna", (req, res) => {

  const { idMascota, nombreVacuna, fechaAplicacion } = req.body;

  db.query(
    "INSERT INTO vacuna (idMascota, nombreVacuna, fechaAplicacion) VALUES (?, ?, ?)",
    [idMascota, nombreVacuna, fechaAplicacion],
    (err) => {

      if (err) {
        console.log(err);
        return res.send("❌ Error");
      }

      res.send("✅ Vacuna registrada");

    }
  );

});


// ✅ AGREGAR DIAGNÓSTICO DESDE EXPEDIENTE (HISTORIAL)
app.get("/expediente/:id", (req, res) => {

  const id = req.params.id;

  db.query("SELECT * FROM mascota WHERE idMascota=?", [id], (err, mascota) => {

    if (err) return res.send([]);

    db.query("SELECT * FROM consulta WHERE idMascota=?", [id], (err, consultas) => {

      db.query("SELECT * FROM vacuna WHERE idMascota=?", [id], (err, vacunas) => {

            db.query(
        "SELECT * FROM receta WHERE idConsulta IN (SELECT idConsulta FROM consulta WHERE idMascota=?)",
        [id],
        (err, recetas) => {
    
        db.query("SELECT * FROM diagnostico WHERE idConsulta IN (SELECT idConsulta FROM consulta WHERE idMascota=?)",
  [id],
  (err, diagnosticos) => {

       db.query("SELECT * FROM tratamiento WHERE idConsulta IN (SELECT idConsulta FROM consulta WHERE idMascota=?)",
  [id],
  (err, tratamientos) => {

    res.json({
      mascota: mascota[0],
      consultas,
      vacunas,
      diagnosticos,
      tratamientos, // ✅ NUEVO
      recetas // ✅ NUEVO
    });

    });

      });

    });

    });

  });

  });

});


// ✅ AGREGAR DIAGNÓSTICO DESDE EXPEDIENTE (HISTORIAL)
app.post("/diagnostico", (req, res) => {

  const { idConsulta, descripcion, fecha } = req.body;

  if (!idConsulta || !descripcion) {
    return res.send("❌ Faltan datos");
  }

  db.query(
    "INSERT INTO diagnostico (idConsulta, descripcion, fecha) VALUES (?, ?, ?)",
    [idConsulta, descripcion, fecha],
    (err) => {

      if (err) {
        console.log(err);
        return res.send("❌ Error al guardar diagnóstico");
      }

      res.send("✅ Diagnóstico guardado");

    }
  );

});


// ✅ AGREGAR VACUNA DESDE EXPEDIENTE (HISTORIAL)
app.post("/vacuna", (req, res) => {

  const { idMascota, nombreVacuna, fechaAplicacion } = req.body;

  if (!idMascota || !nombreVacuna || !fechaAplicacion) {
    return res.send("❌ Faltan datos");
  }

  db.query(
    "INSERT INTO vacuna (idMascota, nombreVacuna, fechaAplicacion) VALUES (?, ?, ?)",
    [idMascota, nombreVacuna, fechaAplicacion],
    (err) => {

      if (err) {
        console.log(err);
        return res.send("❌ Error al guardar vacuna");
      }

      res.send("✅ Vacuna guardada");

    }
  );

});


// ✅ ACTUALIZAR DATOS DE MASCOTA DESDE EXPEDIENTE (HISTORIAL)
app.put("/mascota/:id", (req, res) => {

  const { edad_valor, edad_tipo, peso } = req.body;

  db.query(
    "UPDATE mascota SET edad_valor=?, edad_tipo=?, peso=? WHERE idMascota=?",
    [edad_valor, edad_tipo, peso, req.params.id],
    (err) => {

      if (err) {
        console.log(err);
        return res.send("❌ Error al actualizar");
      }

      res.send("✅ Datos actualizados");

    }
  );

});


// ================= NUEVA RUTA PARA DASHBOARD DE CITAS =================
app.get("/citas/dashboard", (req, res) => {

  db.query(`
    SELECT COUNT(*) AS pendientes
    FROM cita
    WHERE estado = 'pendiente'
  `, (err, result) => {

    if (err) {
      console.log(err);
      return res.json({ pendientes: 0 });
    }

    res.json(result[0]);
  });

});


// ================= RUTA PARA ELIMINAR CITA =================
app.delete("/citas/:id", (req, res) => {
  const id = req.params.id;

  const query = "DELETE FROM cita WHERE idCita = ?";

  db.query(query, [id], (err) => {
    if (err) {
      console.error(err);
      return res.send("Error al eliminar");
    }

    res.send("✅ Cita eliminada");
  });
});



// ✅ GUARDAR RECETA
app.post("/recetas", (req, res) => {

  const { idCliente, idMascota, indicaciones, medicamento, dosis, duracion } = req.body;

  // 1. validar cliente
  db.query("SELECT * FROM cliente WHERE idCliente=?", [idCliente], (err, cliente) => {

    if (cliente.length === 0) {
      return res.send("❌ Cliente no existe");
    }

    // 2. validar mascota
    db.query("SELECT * FROM mascota WHERE idMascota=?", [idMascota], (err, mascota) => {

      if (mascota.length === 0) {
        return res.send("❌ Mascota no existe");
      }

      // 3. verificar relación
      if (mascota[0].idCliente != idCliente) {
        return res.send("❌ No pertenece");
      }

      // 4. obtener última consulta
      db.query(
        "SELECT * FROM consulta WHERE idMascota=? ORDER BY fecha DESC LIMIT 1",
        [idMascota],
        (err, consulta) => {

          if (consulta.length === 0) {
            return res.send("❌ No hay consultas");
          }

          let idConsulta = consulta[0].idConsulta;
          let fecha = new Date().toISOString().slice(0,10);

          // ✅ GUARDAR RECETA
          db.query(
            "INSERT INTO receta (idConsulta, fecha, indicaciones) VALUES (?, ?, ?)",
            [idConsulta, fecha, indicaciones],
          );

          // ✅ GUARDAR TRATAMIENTO
          db.query(
            "INSERT INTO tratamiento (idConsulta, medicamento, dosis, duracion) VALUES (?, ?, ?, ?)",
            [idConsulta, medicamento, dosis, duracion],
          );

          res.send("✅ Receta y tratamiento guardados");
        }
      );

    });

  });

});


// ✅ GUARDAR PAGO
app.post("/pagos", (req, res) => {
    const { idConsulta, monto, metodoPago } = req.body;
    
    // Ajusta los nombres de columna según tu tabla de pagos
    const sql = "INSERT INTO pago (idConsulta, monto, metodoPago, fecha) VALUES (?, ?, ?, NOW())";
    
    db.query(sql, [idConsulta, monto, metodoPago], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ ok: false, mensaje: "Error al registrar pago" });
        }
        res.json({ ok: true, mensaje: "✅ Pago registrado", idPago: result.insertId });
    });
});


// ✅ OBTENER ÚLTIMA CONSULTA
app.get("/consulta/ultima", (req, res) => {
  db.query(
    "SELECT * FROM consulta ORDER BY idConsulta DESC LIMIT 1",
    (err, result) => {
      if (err || result.length === 0) {
        return res.send(null);
      }
      res.json(result[0]);
    }
  );
});


// ================= NUEVA RUTA PARA CONTAR CONSULTAS =================
// ✅ CONTAR CONSULTAS
app.get("/consultas/count", (req, res) => {
  db.query(
    "SELECT COUNT(*) AS total FROM consulta",
    (err, result) => {
      if (err) {
        console.log(err);
        return res.json({ total: 0 });
      }
      res.json(result[0]);
    }
  );
});


// ================= RUTA PARA OBTENER AGENDA (CITAS + CONSULTAS) =================
app.get("/agenda", (req, res) => {

  db.query(`
    SELECT fecha, tipo AS tipoServicio, 'cita' AS tipo FROM cita
    UNION
    SELECT fecha, 'local' AS tipoServicio, 'consulta' AS tipo FROM consulta
  `, (err, result) => {

    if (err) {
      console.log(err);
      return res.json([]);
    }

    res.json(result);

  });

});


// ✅ GUARDAR MASCOTA 
app.post("/paciente", (req, res) => {
let { idDueno, nombrePaciente, especie, raza, peso, edad_valor, edad_tipo, sexo } = req.body;

// ✅ LIMPIAR DATOS
nombrePaciente = nombrePaciente.trim().toLowerCase();

  // ✅ 1. VALIDACIONES PRIMERO
    if (!idDueno || isNaN(idDueno)) {
      return res.send("❌ ID del cliente inválido");
    }

    if (!nombrePaciente || !nombrePaciente.trim() ||
    !especie || !especie.trim() ||
    !raza || !raza.trim()) {
      return res.send("❌ Datos incompletos");
    }

    if (edad_valor && (!edad_valor.trim() || isNaN(edad_valor))) {
      return res.send("❌ Edad inválida");
    }

    if (typeof peso === "string") {
      peso = peso.trim();
    }

    if (peso === undefined || peso === null || peso === "" || isNaN(peso)) {
      return res.send("❌ Peso inválido");
    }


  // ✅ 2. VALIDAR DUPLICADOS
  db.query(
    "SELECT * FROM mascota WHERE idCliente = ? AND LOWER (nombre) = ?",
    [idDueno, nombrePaciente],
    (err, result) => {

      if (err) {
        console.log(err);
        return res.send("❌ Error al validar mascota");
      }

      if (result.length > 0) {
        return res.send("❌ Este cliente ya tiene una mascota con ese nombre");
      }

      // ✅ 3. INSERT SOLO SI TODO PASA
      const sqlInsert = `
        INSERT INTO mascota
        (idCliente, nombre, especie, raza, peso, edad_valor, edad_tipo, sexo)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.query(sqlInsert, [
        idDueno,
        nombrePaciente,
        especie,
        raza,
        peso,
        edad_valor,
        edad_tipo,
        sexo
      ], (err) => {

        if (err) {
          console.log(err);
          return res.send("❌ Error al insertar");
        }

        res.send("✅ Paciente registrado correctamente");
      });

    }
  );

});



// ✅ 3. CONTADOR DE PACIENTES TOTALES (Para el segundo Card)
app.get("/mascotas/count", (req, res) => {
  db.query("SELECT COUNT(*) AS total FROM mascota WHERE activo = 1", (err, result) => {
    if (err) {
      console.log(err);
      return res.json({ total: 0 });
    }
    res.json(result[0]);
  });
});


// A. Buscar para llenar el formulario
app.get("/paciente/buscar/:id", (req, res) => {
    const id = req.params.id;
    // Usamos '*' para traer todas las columnas y asegurarnos que 'nombre' esté ahí
    db.query("SELECT * FROM mascota WHERE idMascota = ?", [id], (err, result) => {
        if (err) return res.status(500).send("Error en la base de datos");
        if (result.length === 0) return res.status(404).send("Paciente no encontrado");
        
        console.log("Datos recuperados del servidor:", result[0]); // <--- MIRA TU TERMINAL
        res.json(result[0]); // Enviamos todo el objeto
    });
});

// B. Actualizar los datos
app.put("/paciente/actualizar", (req, res) => {
    const { idMascota, nombre, especie, raza, edad_valor, edad_tipo, peso, sexo } = req.body;
    const sql = `UPDATE mascota SET nombre=?, especie=?, raza=?, edad_valor=?, edad_tipo=?, peso=?, sexo=? WHERE idMascota=?`;
    
    db.query(sql, [nombre, especie, raza, edad_valor, edad_tipo, peso, sexo, idMascota], (err, result) => {
        if (err) return res.status(500).send("Error al actualizar");
        res.send("✅ Paciente actualizado con éxito");
    });
});


// ✅ VALIDACIÓN CRUZADA EN TIEMPO REAL (ID vs NOMBRE DEL DUEÑO)
app.post("/pacientes/validar-dueno", (req, res) => {
  const { idDueno, nombreDueno } = req.body;

  db.query(
    "SELECT * FROM cliente WHERE idCliente = ? AND nombre = ?",
    [idDueno, nombreDueno],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ valido: false, mensaje: "❌ Error al validar en el servidor" });
      }
      if (result.length === 0) {
        return res.json({ valido: false, mensaje: "⚠️ El nombre no coincide con el ID de cliente registrado." });
      }
      res.json({ valido: true, mensaje: "✅ Dueño verificado correctamente." });
    }
  );
});


// ✅ BUSCAR CLIENTE POR ID (Para eliminar o modificar)
app.get("/clientes/:id", (req, res) => {
  const id = req.params.id;

  db.query("SELECT * FROM cliente WHERE idCliente = ?", [id], (err, result) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }

    res.json(result);
  });
});


// ✅ BUSCAR PACIENTE
app.get("/pacientes/:id", (req, res) => {
  const id = req.params.id;

  db.query("SELECT * FROM mascota WHERE idMascota = ?", [id], (err, result) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }

    res.json(result);
  });
});

// ✅ REACTIVAR CLIENTE
app.put("/cliente/reactivar/:id", (req, res) => {
  const id = req.params.id;
  
  db.query("UPDATE cliente SET activo = 1 WHERE idCliente = ?", [id], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send("❌ Error al reactivar cliente");
    }
    res.send("✅ Cliente reactivado correctamente");
  });
});

// ✅ REACTIVAR MASCOTA
app.put("/mascota/reactivar/:id", (req, res) => {
  const id = req.params.id;
  
  db.query("UPDATE mascota SET activo = 1 WHERE idMascota = ?", [id], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send("❌ Error al reactivar mascota");
    }
    res.send("✅ Mascota reactivada correctamente");
  });
});

// ✅ REACTIVAR VETERINARIO
app.put("/veterinario/reactivar/:id", (req, res) => {
  const id = req.params.id;
  
  db.query("UPDATE veterinario SET activo = 1 WHERE idVeterinario = ?", [id], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send("❌ Error al reactivar veterinario");
    }
    res.send("✅ Veterinario reactivado correctamente");
  });
});

// ✅ OBTENER CLIENTES INACTIVOS
app.get("/clientes/inactivos", (req, res) => {
  db.query("SELECT * FROM cliente WHERE activo = 0", (err, result) => {
    if (err) {
      console.log(err);
      return res.send([]);
    }
    res.json(result);
  });
});

// ✅ OBTENER MASCOTAS INACTIVAS
app.get("/mascotas/inactivas", (req, res) => {
  db.query(`
    SELECT m.idMascota, m.nombre, c.nombre AS cliente, m.idCliente
    FROM mascota m
    LEFT JOIN cliente c ON m.idCliente = c.idCliente
    WHERE m.activo = 0 ORDER BY m.nombre
  `, (err, result) => {
    if (err) {
      console.log(err);
      return res.send([]);
    }
    res.json(result);
  });
});
