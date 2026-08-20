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

// ==================== MUNDO 2: ISLA (espiral) ====================
export const CABINS_WORLD2 = [
    { id: 1,  x: 50,   z: 0,    template: 2, name: 'Sesión 1',  npcName: 'Mentora Ada',    color: 0x2f80ed },
    { id: 2,  x: 90,   z: 60,   template: 1, name: 'Sesión 2',  npcName: 'Profe For',     color: 0xf59e0b },
    { id: 3,  x: 60,   z: 130,  template: 3, name: 'Sesión 3',  npcName: 'Coach Def',     color: 0x8b5cf6 },
    { id: 4,  x: -40,  z: 160,  template: 1, name: 'Sesión 4',  npcName: 'Guia Mapa',     color: 0x06b6d4 },
    { id: 5,  x: -130, z: 120,  template: 2, name: 'Sesión 5',  npcName: 'Profe Texto',   color: 0xec4899 },
    { id: 6,  x: -150, z: 30,   template: 3, name: 'Sesión 6',  npcName: 'Coach Archivo', color: 0x14b8a6 },
    { id: 7,  x: -120, z: -60,  template: 1, name: 'Sesión 7',  npcName: 'Mentor Error',  color: 0xf97316 },
    { id: 8,  x: -50,  z: -130, template: 2, name: 'Sesión 8',  npcName: 'Guia Clase',    color: 0xa855f7 },
    { id: 9,  x: 50,   z: -150, template: 3, name: 'Sesión 9',  npcName: 'Coach Dato',    color: 0xeab308 },
    { id: 10, x: 130,  z: -100, template: 1, name: 'Sesión 10', npcName: 'Guia Peticion', color: 0x3b82f6 },
    { id: 11, x: 140,  z: -20,  template: 2, name: 'Sesión 11', npcName: 'Coach Final',   color: 0x0ea5e9 }
];

// ==================== CASAS DEMO WORLD 1 (original) ====================
export const DEMO_HOUSES = [
    { id: 'A', sessionId: 12, x: -50,  z: -240, seed: 480,  name: 'Sesión 12', npcName: 'Arquitecta Py',  color: 0xff9f1c },
    { id: 'B', sessionId: 13, x: 70,   z: -240, seed: 1407, name: 'Sesión 13', npcName: 'Ingeniera Loop', color: 0x9b5de5 },
    { id: 'C', sessionId: 14, x: 180,  z: -180, seed: 2328, name: 'Sesión 14', npcName: 'Profe Bloque',   color: 0xf15bb5 },
    { id: 'D', sessionId: 15, x: 240,  z: -70,  seed: 237,  name: 'Sesión 15', npcName: 'Mentor Listas',  color: 0x00bbf9 },
    { id: 'E', sessionId: 16, x: 230,  z: 110,  seed: 43,   name: 'Sesión 16', npcName: 'Guia Main',      color: 0xfee440 }
];

// ==================== CASAS DEMO WORLD 2 ====================
export const DEMO_HOUSES_WORLD2 = [
    { id: 'A', sessionId: 12, x: 100,  z: -170, seed: 777,  name: 'Sesión 12', npcName: 'Arquitecta Py',  color: 0xff9f1c },
    { id: 'B', sessionId: 13, x: -80,  z: -190, seed: 1407, name: 'Sesión 13', npcName: 'Ingeniera Loop', color: 0x9b5de5 },
    { id: 'C', sessionId: 14, x: -170, z: -110, seed: 2328, name: 'Sesión 14', npcName: 'Profe Bloque',   color: 0xf15bb5 },
    { id: 'D', sessionId: 15, x: -180, z: 30,   seed: 237,  name: 'Sesión 15', npcName: 'Mentor Listas',  color: 0x00bbf9 },
    { id: 'E', sessionId: 16, x: 180,  z: 80,   seed: 43,   name: 'Sesión 16', npcName: 'Guia Main',      color: 0xfee440 }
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
    'Mentora Ada': [
        { text: 'Hola viajero! Soy Mentora Ada. Vas a descubrir Python y no necesitas ser un experto para empezar. Que es Python? Un lenguaje de programacion, es decir, un idioma para dar instrucciones a la computadora. Y tiene una gran ventaja: sus instrucciones se leen casi como texto en espanol.', responses: [
            { text: 'Y donde se usa Python?', next: 1 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Esta en mas lugares de los que imaginas! YouTube, Instagram, Google y Netflix usan Python en parte de su codigo. Tambien la NASA, el cine con efectos especiales y hasta los robots. Es una de las herramientas mas pedidas en el mundo laboral. Tendras lo que usan los profesionales.', responses: [
            { text: 'Que puedo lograr yo?', next: 2 },
            { text: 'Abrir material de la sesion (Drive)', url: SESSION_LINKS.drive },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Con Python puedes crear juegos, apps, animaciones, automatizar tareas aburridas, construir inteligencias artificiales y mucho mas. Pero todo empieza con algo pequeno: lograr que la computadora muestre texto en pantalla. Eso ya es programar.', responses: [
            { text: 'Que hare en esta sesion?', next: 3 },
            { text: 'Abrir editor VSCode.dev', url: SESSION_LINKS.vsCode },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'La meta es escribir un programa que muestre un MENU en la consola. Usaras print() para mostrar cada linea y cadenas de texto (esas que van entre comillas) para personalizar lo que se ve: print("1. Jugar"); print("2. Puntajes"); print("3. Salir"). Si lo logras, ya creaste y ejecutaste tu primer programa funcional. Acepta el reto!', responses: [
            { text: 'Acepto el reto!', next: -1 },
            { text: 'Abrir material de la sesion (Drive)', url: SESSION_LINKS.drive },
            { text: 'Abrir guia oficial de Python', url: 'https://docs.python.org/es/3/tutorial/introduction.html' }
        ]}
    ],
    'Arquitecta Py': [
        { text: 'Mira esta casa: se construyo siguiendo un plano. En Python, las funciones son como planos: las defines una vez con def y luego puedes construir (llamarlas) las veces que quieras.', responses: [
            { text: 'Como se define una funcion?', next: 1 },
            { text: 'Abrir guia de funciones', url: 'https://docs.python.org/es/3/tutorial/controlflow.html#defining-functions' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Asi: def saludo(): imprime un saludo. Despues, cada vez que escribas saludo() el bloque se ejecuta. Tu programa queda ordenado y reutilizable, igual que usar el mismo plano para varias casas.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto de clase: define una funcion dibujar_casa() que imprima una casa con print(), y llamala 3 veces seguidas.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de print', url: 'https://docs.python.org/es/3/library/functions.html#print' }
        ]}
    ],
    'Ingeniera Loop': [
        { text: 'Esta casa es larga porque repite el mismo patron. En Python, los bucles hacen eso: repiten instrucciones sin copiar y pegar.', responses: [
            { text: 'Como se escribe un bucle?', next: 1 },
            { text: 'Abrir guia de bucles', url: 'https://docs.python.org/es/3/tutorial/controlflow.html#for-statements' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'for i in range(5): repite el bloque 5 veces. Con while repites mientras se cumpla una condicion. El contador i cambia en cada vuelta.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto de clase: usa un for para imprimir los numeros del 1 al 10 y su cuadrado.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de range', url: 'https://docs.python.org/es/3/library/stdtypes.html#range' }
        ]}
    ],
    'Profe Bloque': [
        { text: 'La clave de Python son los bloques: las lineas que estan tabuladas juntas forman un bloque que se ejecuta junto, como los pisos de una casa.', responses: [
            { text: 'Que pasa si no indentas?', next: 1 },
            { text: 'Abrir guia de indentacion', url: 'https://docs.python.org/es/3/tutorial/controlflow.html#first-steps-towards-programming' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Python te avisa con un error si falta la indentacion, porque no sabria a que bloque pertenece cada linea. Por eso el orden importa tanto como las palabras.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto de clase: escribe un if con dos lineas indentadas dentro y observa como se agrupan en un mismo bloque.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de if', url: 'https://docs.python.org/es/3/tutorial/controlflow.html#if-statements' }
        ]}
    ],
    'Mentor Listas': [
        { text: 'Una lista es como una casa con extension: puedes agregarle habitaciones cuando lo necesites. En Python se escribe con corchetes [ ].', responses: [
            { text: 'Como se usa?', next: 1 },
            { text: 'Abrir guia de listas', url: 'https://docs.python.org/es/3/tutorial/datastructures.html#more-on-lists' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Con append() agregas un elemento al final, con len() sabes cuantos hay y accedes por posicion: mi_lista[0] es el primero.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto de clase: crea una lista con 3 frutas, agrega una mas con append() y muestra la lista completa.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de listas', url: 'https://docs.python.org/es/3/tutorial/datastructures.html#more-on-lists' }
        ]}
    ],
    'Guia Main': [
        { text: 'Todo programa en Python empieza por la primera linea, pero es buena practica escribir if __name__ == "__main__": para tener una entrada clara.', responses: [
            { text: 'Para que sirve?', next: 1 },
            { text: 'Abrir guia de estructura', url: 'https://docs.python.org/es/3/tutorial/modules.html#executing-modules-as-scripts' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Asi tu codigo funciona como programa cuando lo ejecutas, pero no se ejecuta todo si otro archivo lo importa. Es la puerta principal de tu casa de codigo.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto de clase: escribe un menu con if __name__ == "__main__": que llame a dos funciones que definas.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de modulos', url: 'https://docs.python.org/es/3/tutorial/modules.html' }
        ]}
    ],
    // ---- NUEVAS CABAÑAS (13-16) ----
    'Coach Def': [
        { text: 'Las funciones son bloques de codigo reutilizables. Se definen con def y pueden recibir parametros.', responses: [
            { text: 'Como se crea una?', next: 1 },
            { text: 'Abrir guia de funciones', url: 'https://docs.python.org/es/3/tutorial/controlflow.html#defining-functions' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Ejemplo: def saludar(nombre): print("Hola " + nombre). Luego la llamas: saludar("Mundo").', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: define una funcion que reciba un numero y devuelva su doble. Llamala con 3 valores distintos.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de return', url: 'https://docs.python.org/es/3/tutorial/controlflow.html#more-on-defining-functions' }
        ]}
    ],
    'Profe For': [
        { text: 'Los bucles for repiten una tarea para cada elemento de una secuencia. Son la forma mas comun de repetir en Python.', responses: [
            { text: 'Como funciona?', next: 1 },
            { text: 'Abrir guia de for', url: 'https://docs.python.org/es/3/tutorial/controlflow.html#for-statements' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'for i in range(5): ejecuta el bloque 5 veces con i = 0,1,2,3,4. Tambien puedes iterar listas: for fruta in ["manzana","pera"].', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: usa un for para sumar los numeros del 1 al 100. Guarda el resultado en una variable y muestralo.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de range', url: 'https://docs.python.org/es/3/library/stdtypes.html#range' }
        ]}
    ],
    'Guia Mapa': [
        { text: 'Un diccionario almacena pares clave-valor. Es como un mapa: cada direccion (clave) lleva a un lugar (valor).', responses: [
            { text: 'Como se crea?', next: 1 },
            { text: 'Abrir guia de dict', url: 'https://docs.python.org/3/tutorial/datastructures.html#dictionaries' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Se escribe con llaves: mi_dict = {"nombre": "Ana", "edad": 12}. Accedes con mi_dict["nombre"].', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un diccionario con 3 productos y sus precios. Usa .get() para buscar el precio de uno que exista y uno que no.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de get', url: 'https://docs.python.org/3/library/stdtypes.html#dict.get' }
        ]}
    ],
    'Profe Texto': [
        { text: 'Las cadenas (strings) son texto entre comillas. Puedes concatenar con + y repetir con *.', responses: [
            { text: 'Que operaciones puedo hacer?', next: 1 },
            { text: 'Abrir guia de strings', url: 'https://docs.python.org/3/tutorial/dataframes.html#strings' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Metodos utiles: .upper(), .lower(), .split(), .replace(). Ejemplo: "hola".upper() devuelve "HOLA".', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: pide un nombre al usuario con input() y muestra cuantos caracteres tiene usando len().', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de len', url: 'https://docs.python.org/3/library/functions.html#len' }
        ]}
    ],
    'Coach Archivo': [
        { text: 'Python puede leer y escribir archivos de texto. Usa open() con modos "r" (leer), "w" (escribir) o "a" (agregar).', responses: [
            { text: 'Como se usa?', next: 1 },
            { text: 'Abrir guia de archivos', url: 'https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Con with open(" archivo.txt") as f: el archivo se cierra automaticamente. Usa f.read() o f.readlines().', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: escribe un programa que guarde tu nombre en un archivo y otro que lo lea y lo muestre por pantalla.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de open', url: 'https://docs.python.org/3/library/functions.html#open' }
        ]}
    ],
    'Mentor Error': [
        { text: 'Los errores son parte del aprendizaje. Python te da mensajes descriptivos para encontrar el problema rapido.', responses: [
            { text: 'Que tipos de error hay?', next: 1 },
            { text: 'Abrir guia de errores', url: 'https://docs.python.org/3/tutorial/errors.html' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Los mas comunes: SyntaxError (falta algo), TypeError (tipo incorrecto), NameError (variable no existe), IndexError (fuera de rango).', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: escribe codigo con un error intencional y usa try/except para manejarlo sin que el programa se detenga.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de try', url: 'https://docs.python.org/3/tutorial/errors.html#handling-exceptions' }
        ]}
    ],
    'Guia Clase': [
        { text: 'Las clases son moldes para crear objetos. Un objeto tiene atributos (datos) y metodos (acciones).', responses: [
            { text: 'Como se crea una clase?', next: 1 },
            { text: 'Abrir guia de clases', url: 'https://docs.python.org/3/tutorial/classes.html' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'class Casa: define un molde. __init__ es el constructor. Cada Casa() creada es una instancia con sus propios valores.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea una clase Jugador con nombre y vida. Crea dos jugadores y haz que uno ataque al otro (resta vida).', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de __init__', url: 'https://docs.python.org/3/tutorial/classes.html#class-objects' }
        ]}
    ],
    'Coach Dato': [
        { text: 'JSON es un formato para intercambiar datos. Python lo maneja con el modulo json: import json.', responses: [
            { text: 'Como se usa?', next: 1 },
            { text: 'Abrir guia de json', url: 'https://docs.python.org/3/library/json.html' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'json.dumps() convierte un diccionario a texto JSON. json.loads() lo convierte de vuelta a diccionario.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: crea un diccionario de jugador, guárdalo en un archivo .json y vuelve a leerlo para verificar que es igual.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de dumps', url: 'https://docs.python.org/3/library/json.html#json.dumps' }
        ]}
    ],
    'Guia Peticion': [
        { text: 'Las APIs permiten que tu programa hable con servicios externos. En Python usas requests para hacer peticiones HTTP.', responses: [
            { text: 'Como hago una peticion?', next: 1 },
            { text: 'Abrir guia de requests', url: 'https://realpython.com/python-requests/' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'import requests; r = requests.get("url"); data = r.json(). Asi obtienes datos de cualquier API pública.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto: usa requests para obtener datos de una API publica de Pokemon y muestra el nombre y peso del pokemon #25.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir pokeapi', url: 'https://pokeapi.co/docs/v2' }
        ]}
    ],
    'Coach Final': [
        { text: 'Este es el proyecto final: combina todo lo aprendido para crear un programa completo con funciones, clases y archivos.', responses: [
            { text: 'Que debo incluir?', next: 1 },
            { text: 'Abrir ejemplo de proyecto', url: 'https://docs.python.org/3/tutorial/classes.html' },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Piensa en un juego simple o una app de datos. Usa funciones para organizar, clases para modelos y archivos para guardar progreso.', responses: [
            { text: 'Dame un reto', next: 2 },
            { text: 'Cerrar', next: -1 }
        ]},
        { text: 'Reto final: crea un gestor de tareas con menu, que guarde tareas en un archivo y permita agregar, listar y eliminar tareas.', responses: [
            { text: 'Acepto el reto', next: -1 },
            { text: 'Abrir guia de menu', url: 'https://docs.python.org/3/tutorial/inputoutput.html' }
        ]}
    ]
};

export function getCabinDialogues(npcName) {
    return DIALOGUES[npcName] || DIALOGUES['Mentora Ada'];
}

export function buildAllCabins(world) {
    const positions = [];
    for (const cabin of CABINS) {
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
