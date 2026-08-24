import { BLOCK, BLOCK_SIZE, WATER_LEVEL } from './blocks.js';
import { getSurfaceHeight, getBiome, CHUNK_SIZE } from './world.js';
import { HOUSE_TEMPLATES, stampHouse, clearHouseArea, clearHouseBorder } from './houseTemplates.js';
import { generateHouse } from './houseGen.js';

// ==== ENLACES DE LA SESION 1 (edita las URLs aqui) ====
const SESSION_LINKS = {
    vsCode: 'https://vscode.dev',   // editor en linea
    drive: ''                       // TODO: pega aqui la URL de tu archivo de Drive
};

// ==================== MUNDO 1: BOSQUE (circular) ====================
export const CABINS_WORLD1 = [
    { id: 1,  x: 235,  z: 50,   template: 1, name: 'Sesión 1',  npcName: 'Mentora Ada',    color: 0x2f80ed },
    { id: 2,  x: 200,  z: 140,  template: 2, name: 'Sesión 2',  npcName: 'Profe For',     color: 0xf59e0b },
    { id: 3,  x: 110,  z: 220,  template: 3, name: 'Sesión 3',  npcName: 'Coach Def',     color: 0x8b5cf6 },
    { id: 4,  x: -30,  z: 245,  template: 1, name: 'Sesión 4',  npcName: 'Guia Mapa',     color: 0x06b6d4 },
    { id: 5,  x: -140, z: 210,  template: 2, name: 'Sesión 5',  npcName: 'Profe Texto',   color: 0xec4899 },
    { id: 6,  x: -220, z: 120,  template: 3, name: 'Sesión 6',  npcName: 'Coach Archivo', color: 0x14b8a6 },
    { id: 7,  x: -245, z: -10,  template: 1, name: 'Sesión 7',  npcName: 'Mentor Error',  color: 0xf97316 },
    { id: 8,  x: -210, z: -130, template: 2, name: 'Sesión 8',  npcName: 'Guia Clase',    color: 0xa855f7 },
    { id: 9,  x: -130, z: -220, template: 3, name: 'Sesión 9',  npcName: 'Coach Dato',    color: 0xeab308 },
    { id: 10, x: 20,   z: -245, template: 1, name: 'Sesión 10', npcName: 'Guia Peticion', color: 0x3b82f6 },
    { id: 11, x: 140,  z: -210, template: 2, name: 'Sesión 11', npcName: 'Coach Final',   color: 0x0ea5e9 }
];

// ==================== MUNDO 2: ARCADE/Isla (espiral) — MakeCode Arcade ====================
export const CABINS_WORLD2 = [
    { id: 1,  x: 50,   z: 0,    template: 2, name: 'Sesión 1',  npcName: 'Guía Sprite',      color: 0x4a9eff },
    { id: 2,  x: 90,   z: 60,   template: 1, name: 'Sesión 2',  npcName: 'Dev Pixel',        color: 0xf59e0b },
    { id: 3,  x: 60,   z: 130,  template: 3, name: 'Sesión 3',  npcName: 'Artista Byte',     color: 0x8b5cf6 },
    { id: 4,  x: -40,  z: 160,  template: 1, name: 'Sesión 4',  npcName: 'Chef Cursor',      color: 0x06b6d4 },
    { id: 5,  x: -130, z: 120,  template: 2, name: 'Sesión 5',  npcName: 'Motor Física',     color: 0xec4899 },
    { id: 6,  x: -150, z: 30,   template: 3, name: 'Sesión 6',  npcName: 'Saltarín Code',    color: 0x14b8a6 },
    { id: 7,  x: -120, z: -60,  template: 1, name: 'Sesión 7',  npcName: 'Animador Frame',   color: 0xf97316 },
    { id: 8,  x: -50,  z: -130, template: 2, name: 'Sesión 8',  npcName: 'Cazador Gold',     color: 0xeab308 },
    { id: 9,  x: 50,   z: -150, template: 3, name: 'Sesión 9',  npcName: 'Marino Shark',     color: 0x3b82f6 },
    { id: 10, x: 130,  z: -100, template: 1, name: 'Sesión 10', npcName: 'Chef Burger',      color: 0xff6b6b }
];

// ==================== CASAS DEMO WORLD 1 (original) ====================
export const DEMO_HOUSES = [
    { id: 'A', sessionId: 12, x: -50,  z: -240, seed: 480,  name: 'Sesión 12', npcName: 'Arquitecta Py',  color: 0xff9f1c },
    { id: 'B', sessionId: 13, x: 70,   z: -240, seed: 1407, name: 'Sesión 13', npcName: 'Ingeniera Loop', color: 0x9b5de5 },
    { id: 'C', sessionId: 14, x: 180,  z: -180, seed: 2328, name: 'Sesión 14', npcName: 'Profe Bloque',   color: 0xf15bb5 },
    { id: 'D', sessionId: 15, x: 240,  z: -70,  seed: 237,  name: 'Sesión 15', npcName: 'Mentor Listas',  color: 0x00bbf9 },
    { id: 'E', sessionId: 16, x: 230,  z: 110,  seed: 43,   name: 'Sesión 16', npcName: 'Guia Main',      color: 0xfee440 }
];

// ==================== CASAS DEMO WORLD 2: ARCADE (sesiones 11-15) ====================
export const DEMO_HOUSES_WORLD2 = [
    { id: 'A', sessionId: 11, x: 100,  z: -170, seed: 777,  name: 'Sesión 11', npcName: 'FX Master',       color: 0xa855f7 },
    { id: 'B', sessionId: 12, x: -80,  z: -190, seed: 1407, name: 'Sesión 12', npcName: 'Defensor Galaxy',  color: 0x0ea5e9 },
    { id: 'C', sessionId: 13, x: -170, z: -110, seed: 2328, name: 'Sesión 13', npcName: 'Gravedad Lab',     color: 0x10b981 },
    { id: 'D', sessionId: 14, x: -180, z: 30,   seed: 237,  name: 'Sesión 14', npcName: 'Piloto Wing',      color: 0xf43f5e },
    { id: 'E', sessionId: 15, x: 180,  z: 80,   seed: 43,   name: 'Sesión 15', npcName: 'Mentor Final',     color: 0xfee440 }
];

export function getActiveCabins(worldId) {
    return worldId === 2 ? CABINS_WORLD2 : CABINS_WORLD1;
}
export function getActiveDemoHouses(worldId) {
    return worldId === 2 ? DEMO_HOUSES_WORLD2 : DEMO_HOUSES;
}

// Keep original exports for backward compat
export const CABINS = CABINS_WORLD1;

const DIALOGUES = {
    // ========== SESION 1: Primeros pasos en Python ==========
    'Mentora Ada': [
        { text: 'Sesion 1 — Primeros pasos en Python. Bienvenido! Soy Mentora Ada. Hoy aprenderas a mostrar texto en pantalla con print(). Es el primer paso para programar.', responses: [
            { text: 'Como uso print()?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: print(), cadenas de texto (strings) y salida por consola. Ejemplo: print("Hola mundo") muestra Hola mundo en la consola. Las cadenas van entre comillas simples o dobles.', responses: [
            { text: 'Que puedo hacer?', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: escribe un programa que muestre un menu en la consola usando print(). Algo como: print("1. Jugar"); print("2. Puntajes"); print("3. Salir"). Acepta el reto!', responses: [
            { text: 'Acepto el reto!', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 2: El lenguaje de los datos ==========
    'Profe For': [
        { text: 'Sesion 2 — El lenguaje de los datos. Soy Profe For. En Python, todo dato tiene un tipo: texto, numero entero, numero decimal o verdadero/falso. Conocerlos es clave.', responses: [
            { text: 'Cuales son los tipos?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: str (texto), int (entero), float (decimal), bool (booleano). Usa type() para saber el tipo: type("hola") devuelve <class "str">. type(42) devuelve <class "int">.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea variables de cada tipo (str, int, float, bool) y usa type() para verificar que son correctos. Muestra todo por pantalla con print().', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 3: Python y las matematicas ==========
    'Coach Def': [
        { text: 'Sesion 3 — Python y las matematicas. Soy Coach Def. Python puede sumar, restar, multiplicar y dividir como una calculadora. Incluso mas avanzado.', responses: [
            { text: 'Que operadores hay?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: + (suma), - (resta), * (multiplicacion), / (division), % (residuo), // (division entera), ** (potencia). Ejemplo: 17 // 5 es 3, y 2 ** 3 es 8.', responses: [
            { text: 'Que mas puedo hacer?', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un programa que calcule el area de un rectangulo (base * altura), el residuo de una division y la potencia de un numero. Muestra los resultados.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 4: La logica de Python ==========
    'Guia Mapa': [
        { text: 'Sesion 4 — La logica de Python. Soy Guia Mapa. Para tomar decisiones, Python compara valores. Esto permite que tu programa reaccione segun lo que pase.', responses: [
            { text: 'Que comparaciones puedo hacer?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: > (mayor que), < (menor que), == (igual a), != (diferente a). Tambien and (y) y or (o) para combinar condiciones. Ejemplo: 5 > 3 and 10 != 8 devuelve True.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: escribe un programa que pida la edad del usuario y compruebe si puede entrar a un cine (edad >= 18). Usa input(), comparaciones y print().', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 5: Guardando informacion ==========
    'Profe Texto': [
        { text: 'Sesion 5 — Guardando informacion. Soy Profe Texto. Las variables guardan datos para usar despues. Es como poner una etiqueta a una caja donde guardas algo.', responses: [
            { text: 'Como creo una variable?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: variables, el operador = (asignar) y condicionales basicos if/else. Ejemplo: nombre = "Ana"; if nombre: print("Hola " + nombre). La variable guarda el dato y la condicion decide que hacer.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea una variable con tu nombre y otra con tu edad. Usa un if para mostrar "Eres mayor de edad" o "Eres menor" segun el valor.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 6: Transformando los datos ==========
    'Coach Archivo': [
        { text: 'Sesion 6 — Transformando los datos. Soy Coach Archivo. A veces necesitas cambiar el tipo de un dato: texto a numero, numero a texto. Python tiene funciones para eso.', responses: [
            { text: 'Que funciones son?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: int() convierte a entero, float() a decimal, str() a texto. Ejemplo: int("25") devuelve 25, str(3.14) devuelve "3.14". Sin esto, "5" + 3 daria error.', responses: [
            { text: 'Para que sirve?', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: "Ver guia", url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: pide al usuario dos numeros con input(), conviertelos a int, suma el resultado y muestralo. Sin int() no funcionaria la suma.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 7: Python toma decisiones ==========
    'Mentor Error': [
        { text: 'Sesion 7 — Python toma decisiones. Soy Mentor Error. Los condicionales permiten que tu programa elija entre caminos distintos segun una condicion.', responses: [
            { text: 'Como funcionan?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: if, elif y else. Ejemplo: if edad >= 18: print("Adulto") elif edad >= 13: print("Adolescente") else: print("Nino"). Python revisa cada condicion en orden.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: escribe un programa que reciba una nota (0-100) y muestre: Aprobado (>=70), Reprobado (<50) o Regular (entre 50 y 69). Usa if, elif y else.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 8: Decisiones dentro de decisiones ==========
    'Guia Clase': [
        { text: 'Sesion 8 — Decisiones dentro de decisiones. Soy Guia Clase. A veces una decision depende de otra: primero verificas una cosa y luego, dentro de esa opcion, verificas otra.', responses: [
            { text: 'Como anido condicionales?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: condicionales anidados. Ejemplo: if llueve: if tengo_paraguas: print("Salgo") else: print("Me quedo") else: print("Salgo sin paraguas"). Cada nivel de indentacion es un bloque interno.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un menu interactivo con 3 opciones. Si elige la opcion 1, pregunta si quiere modo facil o dificil. Si elige la 2, pregunta el idioma. Anida al menos 2 niveles.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 9: Dibujando con Python ==========
    'Coach Dato': [
        { text: 'Sesion 9 — Dibujando con Python. Soy Coach Dato. Python tiene una libreria llamada Turtle que permite dibujar figuras geometricas con codigo. Es una forma divertida de aprender.', responses: [
            { text: 'Como uso Turtle?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: import (importar librerias), Turtle, funciones y metodos. Ejemplo: import turtle; t = turtle.Turtle(); t.forward(100). Las funciones se llaman con parentesis y reciben parametros.', responses: [
            { text: 'Que puedo dibujar?', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: dibuja un cuadrado usando Turtle. Importa la libreria, crea la tortuga y usa forward() y right() 4 veces para formar el cuadrado.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 10: El poder de los textos ==========
    'Guia Peticion': [
        { text: 'Sesion 10 — El poder de los textos. Soy Guia Peticion. Los strings tienen metodos que los transforman: cambiar mayusculas, buscar, reemplazar, medir. Son herramientas muy utiles.', responses: [
            { text: 'Que metodos hay?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: lower() minusculas, split() dividir texto, replace() reemplazar, len() longitud. Ejemplo: "Python".lower() devuelve "python". "a,b,c".split(",") devuelve ["a","b","c"].', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: pide un texto al usuario, muestra su longitud con len(), conviertelo a minusculas con lower() y reemplaza una palabra con replace().', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 11: Organizando informacion ==========
    'Coach Final': [
        { text: 'Sesion 11 — Organizando informacion. Soy Coach Final. Las listas guardan varios datos en una sola variable. Son como una fila de cajas donde puedes agregar, quitar o buscar cosas.', responses: [
            { text: 'Como creo una lista?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: [] para crear, append() para agregar, remove() para eliminar, indices para acceder, in para buscar. Ejemplo: frutas = ["manzana","pera"]; frutas.append("uva").', responses: [
            { text: 'Que mas puedo hacer?', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea una lista de 3 compras. Agrega 2 mas con append(), elimina 1 con remove() y muestra cuantos elementos quedan con len().', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 12: Datos que no cambian ==========
    'Arquitecta Py': [
        { text: 'Sesion 12 — Datos que no cambian. Soy Arquitecta Py. Las tuplas son como las listas pero inmutables: una vez creadas, no puedes modificarlas. Son utiles para datos fijos.', responses: [
            { text: 'Como se crea una tupla?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: () para crear tuplas, indices para acceder, len() longitud, max() y min() para valores extremos. Ejemplo: dias = ("lun","mar","mie"); print(dias[0]) muestra lun.', responses: [
            { text: 'Para que sirve?', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea una tupla con 5 numeros. Muestra el maximo, el minimo y la longitud. Intenta modificar un valor y observa el error que produce Python.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 13: Repitiendo con for ==========
    'Ingeniera Loop': [
        { text: 'Sesion 13 — Repitiendo con for. Soy Ingeniera Loop. El bucle for repite una tarea un numero determinado de veces o para cada elemento de una secuencia.', responses: [
            { text: 'Como funciona for?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: for, range() y acumuladores. Ejemplo: for i in range(1, 11): print(i) muestra del 1 al 10. range(5) va de 0 a 4. Un acumulador suma en cada vuelta: total += i.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: usa un for para sumar los numeros del 1 al 100 y guardar el resultado en un acumulador. Muestra el total final con print().', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 14: El ciclo que no se detiene ==========
    'Profe Bloque': [
        { text: 'Sesion 14 — El ciclo que no se detiene. Soy Profe Bloque. El bucle while repite mientras una condicion sea verdadera. Es como un semaforo que se queda en verde mientras haya gasolina.', responses: [
            { text: 'Como se usa while?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: while, random y contadores. Ejemplo: import random; intentos = 0; while intentos < 3: num = random.randint(1,10); intentos += 1. Siempre incrementa el contador para evitar bucles infinitos.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un juego donde el usuario debe adivinar un numero secreto entre 1 y 10. Tiene 3 intentos. Usa while, random.randint(), input() y comparaciones.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 15: Controlando los ciclos ==========
    'Mentor Listas': [
        { text: 'Sesion 15 — Controlando los ciclos. Soy Mentor Listas. A veces necesitas saltar una iteracion o salir de un bucle antes de tiempo. Python tiene break y continue para eso.', responses: [
            { text: 'Que hacen break y continue?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: break (salir del bucle), continue (saltar a la siguiente vuelta) y while. Ejemplo: for i in range(10): if i == 5: break — se detiene en 5. Continue salta el codigo restante de esa vuelta.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: escribe un while que pida contrasenas. Si es correcta, break. Si es "salir", break. Si no, continue y vuelve a pedir. Limita a 5 intentos con un contador.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 16: Gran desafio CodeAdventure ==========
    'Guia Main': [
        { text: 'Sesion 16 — Gran desafio CodeAdventure. Soy Guia Main. Llegaste al final! Ahora integraras todo lo aprendido en un proyecto completo. Funciones, ciclos, listas, condicionales y archivos.', responses: [
            { text: 'Que debo incluir?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: integracion de conocimientos. Piensa en un gestor de tareas, un juego simple o una calculadora con memoria. Usa funciones para organizar, listas para guardar datos y archivos para persistir.', responses: [
            { text: 'Dame ideas', next: 2 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto final: crea un programa completo con menu, funciones, listas y archivos. Debe poder agregar, listar y eliminar items. Guarda el progreso en un archivo .txt o .json.', responses: [
            { text: 'Acepto el reto!', next: -1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Ver guia', url: '' }
        ]}
    ]
};

const DIALOGUES_WORLD2 = {
    // ========== SESION 1: Introduccion a MakeCode Arcade ==========
    'Guía Sprite': [
        { text: 'Sesion 1 — Introduccion a MakeCode Arcade. Hola! Soy Guia Sprite. MakeCode Arcade es una plataforma para crear videojuegos retro. Tiene una interfaz visual con bloques y codigo.', responses: [
            { text: 'Como abro MakeCode?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: interfaz de usuario, eventos (on start, on A button pressed), estados del juego y colisiones basicas. Cada juego empieza con un sprite y un fondo de pantalla.', responses: [
            { text: 'Que puedo hacer?', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un proyecto nuevo en MakeCode Arcade. Pon un sprite en la pantalla con set mySprite to sprite. Muevelo con los botones A y B. Experimenta!', responses: [
            { text: 'Acepto el reto!', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 2: Mi primer videojuego 2D ==========
    'Dev Pixel': [
        { text: 'Sesion 2 — Mi primer videojuego 2D. Soy Dev Pixel. En esta sesion crearas un juego donde el jugador esquiva obstaculos y recoge puntos.', responses: [
            { text: 'Que mecanicas usare?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: mecanicas de juego, contadores (score, vidas) y temporizadores. Usa change score by 1 para sumar puntos, y set life to 3 para vidas. Los temporizadores crean urgencia.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un juego donde el jugador recoge estrellas (+1 punto) y esquiva rocas (-1 vida). Usa contadores y temporizadores para dificultad progresiva.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 3: Sprites y sonidos ==========
    'Artista Byte': [
        { text: 'Sesion 3 — Sprites y sonidos. Soy Artista Byte. Los sprites son los personajes y objetos de tu juego. Cada sprite tiene imagen, posicion y comportamiento.', responses: [
            { text: 'Que son los sprites?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: tilemaps (mapas de baldosas), sprites, musica y camara. Un tilemap define el escenario. La musica agrega ambiente. La camara sigue al jugador.', responses: [
            { text: 'Que mas puedo usar?', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un tilemap con paredes y suelo. Pon un sprite jugador que se mueva por el mapa. Agrega musica de fondo y efectos de sonido al saltar.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 4: Videojuego del Gato y el Raton ==========
    'Chef Cursor': [
        { text: 'Sesion 4 — Videojuego del Gato y el Raton. Soy Chef Cursor. Crearas un juego donde un gato persigue ratones en un laberinto.', responses: [
            { text: 'Como funciona?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: tilemaps interactivos, sprites interactivos, musica y camara. El gato es el jugador, los ratones son enemigos que se mueven solos. Al atrapar un raton, suena un efecto.', responses: [
            { text: 'Dame detalles', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: diseña un tilemap con paredes. Crea el sprite gato (jugador) y 3 sprites raton (enemigos) que se muevan aleatoriamente. Usa on sprite overlaps para atrapar.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 5: Superposiciones y aceleracion ==========
    'Motor Física': [
        { text: 'Sesion 5 — Superposiciones y aceleracion. Soy Motor Fisica. Los sprites pueden tener gravedad, rebote y aceleracion para simular fisica basica.', responses: [
            { text: 'Como agrego fisica?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: comportamientos (physic on, bounce on wall), dinamicas fisicas (gravedad, velocidad) y logica de juego. Use set mySprite x velocity to 100 para movimiento continuo.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un juego donde una pelota rebote en las paredes con gravedad. Agrega un sprite plataforma que el jugador mueva para atrapar la pelota.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 6: Juego de plataformas ==========
    'Saltarín Code': [
        { text: 'Sesion 6 — Juego de plataformas. Soy Saltarin Code. Los juegos de plataformas tienen saltos, plataformas moviles y enemigos que patrolan.', responses: [
            { text: 'Como creo plataformas?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: escenarios (tilemaps), contadores (vidas, puntos), condiciones de victoria (llegar al final) y condiciones de derrota (sin vidas). Plataformas usan tiles especiales.', responses: [
            { text: 'Que condiciones hay?', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: diseña un nivel de plataformas con 3 niveles de dificultad. Agrega enemigos que se muevan, monedas que recoger y una meta al final del nivel.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 7: Animacion, fotogramas e intervalos ==========
    'Animador Frame': [
        { text: 'Sesion 7 — Animacion, fotogramas e intervalos. Soy Animador Frame. La animacion hace que los sprites se vean vivos: caminar, saltar, atacar.', responses: [
            { text: 'Que son los fotogramas?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: sprites con multiples fotogramas, animacion por intervalos y controles de velocidad. Cada fotograma es una imagen. Al cambiarlas rapido, parece que se mueve.', responses: [
            { text: 'Dame un ejemplo', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un sprite con 4 fotogramas de caminar. Usa el intervalo para cambiar la animacion cada 200ms. Agrega controles para que el sprite cambie de direccion.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 8: Rescate de Monedas ==========
    'Cazador Gold': [
        { text: 'Sesion 8 — Rescate de Monedas. Soy Cazador Gold. Crearas un juego donde el jugador recoge monedas mientras esquiva obstaculos con tiempo limitado.', responses: [
            { text: 'Que objetos usare?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: animacion de personajes, interacciones (overlaps), vidas, puntuacion, contador regresivo y condiciones de victoria/derrota. Las monedas se animan al recogerlas.', responses: [
            { text: 'Como funciona el temporizador?', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un juego con 10 monedas escondidas en un tilemap. Usa un contador regresivo de 60 segundos. Victoria: recoger todas. Derrota: tiempo o vidas agotados.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 9: Tiburon come peces ==========
    'Marino Shark': [
        { text: 'Sesion 9 — Tiburon come peces. Soy Marino Shark. Un tiburón persigue peces que aparecen aleatoriamente. El juego termina si el tiburón no come.', responses: [
            { text: 'Como hago aparecer peces?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: animacion de objetos, interacciones, aparicion y movimiento de objetos (spawn), flujo del juego. Los peces aparecen con setInterval y se mueven con velocidad.', responses: [
            { text: 'Dame detalles del flujo', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un sprite tiburón que el jugador controle. Haz peces aparezcan cada 2 segundos. Al comer uno, +1 punto. Si no comes en 10 segundos, pierdes.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 10: Lluvia de hamburguesas ==========
    'Chef Burger': [
        { text: 'Sesion 10 — Lluvia de hamburguesas. Soy Chef Burger. Objetos caen del cielo y el jugador debe recoger los buenos y esquivar los malos.', responses: [
            { text: 'Que objetos caen?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: animaciones, fotogramas, sonidos, variables (velocidad, dificultad) y velocidad de aparicion. Las hamburguesas buenas dan puntos, las malas quitan vidas.', responses: [
            { text: 'Como aumento dificultad?', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un juego donde hamburguesas y bombas caen del cielo. Recoge hamburguesas (+10 pts) y esquiva bombas (-1 vida). Aumenta la velocidad cada 30 segundos.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 11: Pantalla de inicio y efectos especiales ==========
    'FX Master': [
        { text: 'Sesion 11 — Pantalla de inicio y efectos especiales. Soy FX Master. Toda pantalla de inicio necesita titulo, boton de jugar y efectos visuales atractivos.', responses: [
            { text: 'Como creo una pantalla de inicio?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: objetos dinamicos, interacciones, proyectiles, enemigos, temporizadores y eventos de colision. La pantalla de inicio usa overlay y efectos de transicion.', responses: [
            { text: 'Que efectos puedo usar?', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea una pantalla de inicio con titulo animado, fondo y boton "Jugar". Agrega proyectiles que disparen enemigos y efectos de explosion al colisionar.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 12: Space Invaders ==========
    'Defensor Galaxy': [
        { text: 'Sesion 12 — Space Invaders. Soy Defensor Galaxy. El clasico juego donde una nave defiende la tierra de oleadas de alienigenas.', responses: [
            { text: 'Como funcionan las oleadas?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: sintaxis de programacion (bloques o JavaScript), estructuras de control (for, if), funciones, eventos y estados del juego. Cada oleada mas rapida y numerosa.', responses: [
            { text: 'Dame ideas de implementacion', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea Space Invaders con 3 oleadas. Los alienigenas se mueven en formacion y disparan. El jugador tiene 3 vidas. Al eliminar todos, pasa la siguiente oleada.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 13: Caida libre y velocidad ==========
    'Gravedad Lab': [
        { text: 'Sesion 13 — Caida libre y velocidad. Soy Gravedad Lab. La gravedad afecta a los sprites haciendolos caer. Puedes controlar la velocidad y el rebote.', responses: [
            { text: 'Como aplico gravedad?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: interfaz de usuario (barra de vida, score), eventos (on start, on A pressed), estados (playing, gameover) y colisiones con tilemaps. La gravedad es un valor constante.', responses: [
            { text: 'Que mas puedo controlar?', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un juego donde un objeto caiga con gravedad y el jugador deba atraparlo con una plataforma. Aumenta la gravedad con cada nivel superado.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 14: Creando un Flappy Bird ==========
    'Piloto Wing': [
        { text: 'Sesion 14 — Creando un Flappy Bird. Soy Piloto Wing. El clasico juego de esquivar tuberias con un pajaro que salta al presionar el boton.', responses: [
            { text: 'Como funciona el salto?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: elementos visuales (sprites animados), movimientos dinamicos (gravedad + salto), eventos de juego (on A pressed). El pajaro tiene gravedad constante y salta con impulso.', responses: [
            { text: 'Dame la logica', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: recrea Flappy Bird. El pajaro cae con gravedad y salta al presionar A. Las tuberias se mueven de derecha a izquierda. Puntaje +1 por cada tuberia superada.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ],

    // ========== SESION 15: Proyecto Final ==========
    'Mentor Final': [
        { text: 'Sesion 15 — Proyecto Final. Soy Mentor Final. Llegaste al final! Ahora integraras todo: sprites, fisica, animacion, sonidos, tilemaps y logica de juego.', responses: [
            { text: 'Que debo incluir?', next: 1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Conceptos: personajes con comportamiento diferenciado (jugador, enemigos, items) e interaccion con objetos (overlaps, colisiones). Piensa en un juego completo con inicio, desarrollo y final.', responses: [
            { text: 'Dame ideas de proyectos', next: 2 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto final: crea tu propio videojuego completo. Debe tener: pantalla de inicio, jugador con animacion, enemigos, items coleccionables, sonidos, musica y pantalla de game over.', responses: [
            { text: 'Acepto el reto!', next: -1 },
            { text: 'Abrir MakeCode Arcade', url: 'https://arcade.makecode.com' },
            { text: 'Ver guia', url: '' }
        ]}
    ]
};

export function getCabinDialogues(npcName, worldId) {
    if (worldId === 2) {
        return DIALOGUES_WORLD2[npcName] || DIALOGUES_WORLD2['Guía Sprite'];
    }
    return DIALOGUES[npcName] || DIALOGUES['Mentora Ada'];
}

export function buildAllCabins(world, cabins) {
    const positions = [];
    const list = cabins || CABINS;
    for (const cabin of list) {
        const pos = buildCabinAt(world, cabin);
        if (pos) positions.push(pos);
    }
    return positions;
}

export function buildDemoHouses(world, houses) {
    const results = [];
    const list = houses || DEMO_HOUSES;
    for (const house of list) {
        const r = generateHouse(world, { x: house.x, z: house.z }, house.seed);
        if (r) {
            results.push({ id: house.id, sessionId: house.sessionId, x: house.x, z: house.z, name: house.name, result: r });
        } else {
            console.warn('houseGen: no se pudo generar la casa en', house.x, house.z);
        }
    }
    return results;
}

function buildCabinAt(world, cabin) {
    const tpl = HOUSE_TEMPLATES[(cabin.template - 1) % HOUSE_TEMPLATES.length];
    const w = tpl.layers[0][0].length;
    const d = tpl.layers[0].length;
    const bx = cabin.x - Math.floor(w / 2);
    const bz = cabin.z - Math.floor(d / 2);

    for (let dx = -2; dx < w + 2; dx += 3) {
        for (let dz = -2; dz < d + 2; dz += 3) {
            if (getBiome(bx + dx, bz + dz) === 2) return null;
        }
    }

    let baseY = getSurfaceHeight(cabin.x, cabin.z);
    if (baseY < WATER_LEVEL + 1) baseY = WATER_LEVEL + 1;

    // plataforma aplanada a nivel baseY para que la cabaña quede sobre
    // terreno plano (sin colinas, arboles ni agua pegados a los muros)
    const flatR = Math.ceil(Math.max(w, d) / 2) + 3;
    world.ensureChunks(cabin.x - flatR, cabin.z - flatR, cabin.x + flatR, cabin.z + flatR);
    world.flattenTerrain(cabin.x, cabin.z, flatR, baseY);
    world.clearTreesAround(cabin.x, cabin.z, flatR + 2);

    clearHouseArea(world, tpl, bx, baseY, bz);
    clearHouseBorder(world, tpl, bx, baseY, bz);
    stampHouse(world, tpl, bx, baseY, bz);

    return { x: cabin.x * BLOCK_SIZE, y: baseY * BLOCK_SIZE, z: cabin.z * BLOCK_SIZE };
}
