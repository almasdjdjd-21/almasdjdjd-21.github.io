// Generado por scripts/exportar.py — no editar a mano
window.DATOS = {
 "empresa": "Maricultura Punta Arena S.A.C.",
 "empresa_nota": "Empresa ficticia basada en un caso real de cultivo de concha de abanico en la Bahía de Sechura.",
 "producto": "Concha de abanico (Argopecten purpuratus)",
 "autor": "Emir Alonso Martinez Sanchez",
 "semanas": [
  {
   "n": 1,
   "fecha": "2026-01-05"
  },
  {
   "n": 2,
   "fecha": "2026-01-12"
  },
  {
   "n": 3,
   "fecha": "2026-01-19"
  },
  {
   "n": 4,
   "fecha": "2026-01-26"
  },
  {
   "n": 5,
   "fecha": "2026-02-02"
  },
  {
   "n": 6,
   "fecha": "2026-02-09"
  },
  {
   "n": 7,
   "fecha": "2026-02-16"
  },
  {
   "n": 8,
   "fecha": "2026-02-23"
  },
  {
   "n": 9,
   "fecha": "2026-03-02"
  },
  {
   "n": 10,
   "fecha": "2026-03-09"
  },
  {
   "n": 11,
   "fecha": "2026-03-16"
  },
  {
   "n": 12,
   "fecha": "2026-03-23"
  }
 ],
 "materiales": [
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "costo": 2.5,
   "plazo": 1,
   "stock_inicial": 400,
   "ss": 150,
   "multiplo": 100,
   "merma": 0.05,
   "retorno": 0.02
  },
  {
   "codigo": "0124",
   "descripcion": "Linterna L-02 malla mosquitera 2 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "costo": 28.0,
   "plazo": 3,
   "stock_inicial": 260,
   "ss": 40,
   "multiplo": 50,
   "merma": 0.02,
   "retorno": 0.0
  },
  {
   "codigo": "0125",
   "descripcion": "Linterna L-06 de 6 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "costo": 35.0,
   "plazo": 3,
   "stock_inicial": 230,
   "ss": 40,
   "multiplo": 50,
   "merma": 0.02,
   "retorno": 0.0
  },
  {
   "codigo": "0126",
   "descripcion": "Camiseta de malla Netlon 33 x 180 cm",
   "unidad": "Unidad",
   "costo": 1.8,
   "plazo": 2,
   "stock_inicial": 500,
   "ss": 200,
   "multiplo": 250,
   "merma": 0.05,
   "retorno": 0.02
  },
  {
   "codigo": "0127",
   "descripcion": "Boya de reflote negra",
   "unidad": "Unidad",
   "costo": 18.0,
   "plazo": 2,
   "stock_inicial": 80,
   "ss": 30,
   "multiplo": 20,
   "merma": 0.0,
   "retorno": 0.0
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "costo": 9.5,
   "plazo": 1,
   "stock_inicial": 150,
   "ss": 50,
   "multiplo": 25,
   "merma": 0.03,
   "retorno": 0.01
  },
  {
   "codigo": "0129",
   "descripcion": "Paño anchovetero para cerco perimetral",
   "unidad": "Braza",
   "costo": 14.0,
   "plazo": 4,
   "stock_inicial": 70,
   "ss": 20,
   "multiplo": 20,
   "merma": 0.02,
   "retorno": 0.0
  },
  {
   "codigo": "0130",
   "descripcion": "Malla recolectora (capacho) 1 x 0.70 m",
   "unidad": "Unidad",
   "costo": 6.0,
   "plazo": 2,
   "stock_inicial": 90,
   "ss": 30,
   "multiplo": 30,
   "merma": 0.03,
   "retorno": 0.0
  }
 ],
 "actividades": [
  {
   "codigo": "SIE",
   "nombre": "Siembra de semilla en linternas L-02",
   "unidad": "línea"
  },
  {
   "codigo": "DES",
   "nombre": "Desdoble a linternas L-06",
   "unidad": "línea"
  },
  {
   "codigo": "COR",
   "nombre": "Armado de corral de fondo",
   "unidad": "corral"
  },
  {
   "codigo": "COS",
   "nombre": "Cosecha",
   "unidad": "corral"
  },
  {
   "codigo": "MAN",
   "nombre": "Mantenimiento y reflote",
   "unidad": "línea"
  }
 ],
 "bom": {
  "SIE": {
   "0124": 100,
   "0128": 10,
   "0127": 5
  },
  "DES": {
   "0125": 100,
   "0128": 8,
   "0127": 5
  },
  "COR": {
   "0129": 30,
   "0128": 15,
   "0127": 4
  },
  "COS": {
   "0123": 150,
   "0130": 20,
   "0126": 100
  },
  "MAN": {
   "0127": 2,
   "0128": 3
  }
 },
 "mps": {
  "SIE": [
   2,
   0,
   2,
   0,
   2,
   0,
   0,
   2,
   0,
   0,
   2,
   0
  ],
  "DES": [
   0,
   0,
   0,
   2,
   0,
   2,
   0,
   0,
   2,
   0,
   0,
   2
  ],
  "COR": [
   1,
   0,
   0,
   0,
   0,
   1,
   0,
   0,
   0,
   0,
   0,
   0
  ],
  "COS": [
   0,
   1,
   1,
   0,
   1,
   1,
   0,
   1,
   1,
   0,
   1,
   1
  ],
  "MAN": [
   3,
   3,
   3,
   3,
   3,
   3,
   3,
   3,
   3,
   3,
   3,
   3
  ]
 },
 "recepciones": {
  "0124": {
   "2": 150
  },
  "0129": {
   "3": 40
  }
 },
 "mrp": [
  {
   "codigo": "0123",
   "bruta": [
    0,
    158,
    158,
    0,
    158,
    158,
    0,
    158,
    158,
    0,
    158,
    158
   ],
   "programadas": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    400,
    242,
    184,
    184,
    226,
    168,
    168,
    210,
    152,
    152,
    194,
    236
   ],
   "neta": [
    0,
    0,
    66,
    0,
    124,
    82,
    0,
    140,
    98,
    0,
    156,
    114
   ],
   "recepcion_planificada": [
    0,
    0,
    100,
    0,
    200,
    100,
    0,
    200,
    100,
    0,
    200,
    200
   ],
   "liberacion": [
    0,
    100,
    0,
    200,
    100,
    0,
    200,
    100,
    0,
    200,
    200,
    0
   ],
   "vencidas": [],
   "ss": 150,
   "plazo": 1
  },
  {
   "codigo": "0124",
   "bruta": [
    204,
    0,
    204,
    0,
    204,
    0,
    0,
    204,
    0,
    0,
    204,
    0
   ],
   "programadas": [
    0,
    150,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    56,
    206,
    52,
    52,
    48,
    48,
    48,
    44,
    44,
    44,
    40,
    40
   ],
   "neta": [
    0,
    0,
    38,
    0,
    192,
    0,
    0,
    196,
    0,
    0,
    200,
    0
   ],
   "recepcion_planificada": [
    0,
    0,
    50,
    0,
    200,
    0,
    0,
    200,
    0,
    0,
    200,
    0
   ],
   "liberacion": [
    0,
    200,
    0,
    0,
    200,
    0,
    0,
    200,
    0,
    0,
    0,
    0
   ],
   "vencidas": [
    {
     "semana_necesaria": 3,
     "cantidad": 50
    }
   ],
   "ss": 40,
   "plazo": 3
  },
  {
   "codigo": "0125",
   "bruta": [
    0,
    0,
    0,
    204,
    0,
    204,
    0,
    0,
    204,
    0,
    0,
    204
   ],
   "programadas": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    230,
    230,
    230,
    76,
    76,
    72,
    72,
    72,
    68,
    68,
    68,
    64
   ],
   "neta": [
    0,
    0,
    0,
    14,
    0,
    168,
    0,
    0,
    172,
    0,
    0,
    176
   ],
   "recepcion_planificada": [
    0,
    0,
    0,
    50,
    0,
    200,
    0,
    0,
    200,
    0,
    0,
    200
   ],
   "liberacion": [
    50,
    0,
    200,
    0,
    0,
    200,
    0,
    0,
    200,
    0,
    0,
    0
   ],
   "vencidas": [],
   "ss": 40,
   "plazo": 3
  },
  {
   "codigo": "0126",
   "bruta": [
    0,
    105,
    105,
    0,
    105,
    105,
    0,
    105,
    105,
    0,
    105,
    105
   ],
   "programadas": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    500,
    395,
    290,
    290,
    435,
    330,
    330,
    225,
    370,
    370,
    265,
    410
   ],
   "neta": [
    0,
    0,
    0,
    0,
    15,
    0,
    0,
    0,
    80,
    0,
    0,
    40
   ],
   "recepcion_planificada": [
    0,
    0,
    0,
    0,
    250,
    0,
    0,
    0,
    250,
    0,
    0,
    250
   ],
   "liberacion": [
    0,
    0,
    250,
    0,
    0,
    0,
    250,
    0,
    0,
    250,
    0,
    0
   ],
   "vencidas": [],
   "ss": 200,
   "plazo": 2
  },
  {
   "codigo": "0127",
   "bruta": [
    20,
    6,
    16,
    16,
    16,
    20,
    6,
    16,
    16,
    6,
    16,
    16
   ],
   "programadas": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    60,
    54,
    38,
    42,
    46,
    46,
    40,
    44,
    48,
    42,
    46,
    30
   ],
   "neta": [
    0,
    0,
    0,
    8,
    4,
    4,
    0,
    6,
    2,
    0,
    4,
    0
   ],
   "recepcion_planificada": [
    0,
    0,
    0,
    20,
    20,
    20,
    0,
    20,
    20,
    0,
    20,
    0
   ],
   "liberacion": [
    0,
    20,
    20,
    20,
    0,
    20,
    20,
    0,
    20,
    0,
    0,
    0
   ],
   "vencidas": [],
   "ss": 30,
   "plazo": 2
  },
  {
   "codigo": "0128",
   "bruta": [
    46,
    10,
    30,
    26,
    30,
    42,
    10,
    30,
    26,
    10,
    30,
    26
   ],
   "programadas": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    104,
    94,
    64,
    63,
    58,
    66,
    56,
    51,
    50,
    65,
    60,
    59
   ],
   "neta": [
    0,
    0,
    0,
    12,
    17,
    34,
    0,
    24,
    25,
    10,
    15,
    16
   ],
   "recepcion_planificada": [
    0,
    0,
    0,
    25,
    25,
    50,
    0,
    25,
    25,
    25,
    25,
    25
   ],
   "liberacion": [
    0,
    0,
    25,
    25,
    50,
    0,
    25,
    25,
    25,
    25,
    25,
    0
   ],
   "vencidas": [],
   "ss": 50,
   "plazo": 1
  },
  {
   "codigo": "0129",
   "bruta": [
    31,
    0,
    0,
    0,
    0,
    31,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "programadas": [
    0,
    0,
    40,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    39,
    39,
    79,
    79,
    79,
    48,
    48,
    48,
    48,
    48,
    48,
    48
   ],
   "neta": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "recepcion_planificada": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "liberacion": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "vencidas": [],
   "ss": 20,
   "plazo": 4
  },
  {
   "codigo": "0130",
   "bruta": [
    0,
    21,
    21,
    0,
    21,
    21,
    0,
    21,
    21,
    0,
    21,
    21
   ],
   "programadas": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "disponible": [
    90,
    69,
    48,
    48,
    57,
    36,
    36,
    45,
    54,
    54,
    33,
    42
   ],
   "neta": [
    0,
    0,
    0,
    0,
    3,
    0,
    0,
    15,
    6,
    0,
    0,
    18
   ],
   "recepcion_planificada": [
    0,
    0,
    0,
    0,
    30,
    0,
    0,
    30,
    30,
    0,
    0,
    30
   ],
   "liberacion": [
    0,
    0,
    30,
    0,
    0,
    30,
    30,
    0,
    0,
    30,
    0,
    0
   ],
   "vencidas": [],
   "ss": 30,
   "plazo": 2
  }
 ],
 "ordenes": [
  {
   "codigo": "0124",
   "descripcion": "Linterna L-02 malla mosquitera 2 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 50,
   "semana_pedido": 0,
   "semana_llegada": 3,
   "fecha_pedido": "2026-01-05",
   "fecha_llegada": "2026-01-19",
   "costo_estimado": 1400.0,
   "estado": "URGENTE (pedir ya)"
  },
  {
   "codigo": "0125",
   "descripcion": "Linterna L-06 de 6 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 50,
   "semana_pedido": 1,
   "semana_llegada": 4,
   "fecha_pedido": "2026-01-05",
   "fecha_llegada": "2026-01-26",
   "costo_estimado": 1750.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "cantidad": 100,
   "semana_pedido": 2,
   "semana_llegada": 3,
   "fecha_pedido": "2026-01-12",
   "fecha_llegada": "2026-01-19",
   "costo_estimado": 250.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0124",
   "descripcion": "Linterna L-02 malla mosquitera 2 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 2,
   "semana_llegada": 5,
   "fecha_pedido": "2026-01-12",
   "fecha_llegada": "2026-02-02",
   "costo_estimado": 5600.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0127",
   "descripcion": "Boya de reflote negra",
   "unidad": "Unidad",
   "cantidad": 20,
   "semana_pedido": 2,
   "semana_llegada": 4,
   "fecha_pedido": "2026-01-12",
   "fecha_llegada": "2026-01-26",
   "costo_estimado": 360.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0125",
   "descripcion": "Linterna L-06 de 6 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 3,
   "semana_llegada": 6,
   "fecha_pedido": "2026-01-19",
   "fecha_llegada": "2026-02-09",
   "costo_estimado": 7000.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0126",
   "descripcion": "Camiseta de malla Netlon 33 x 180 cm",
   "unidad": "Unidad",
   "cantidad": 250,
   "semana_pedido": 3,
   "semana_llegada": 5,
   "fecha_pedido": "2026-01-19",
   "fecha_llegada": "2026-02-02",
   "costo_estimado": 450.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0127",
   "descripcion": "Boya de reflote negra",
   "unidad": "Unidad",
   "cantidad": 20,
   "semana_pedido": 3,
   "semana_llegada": 5,
   "fecha_pedido": "2026-01-19",
   "fecha_llegada": "2026-02-02",
   "costo_estimado": 360.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 25,
   "semana_pedido": 3,
   "semana_llegada": 4,
   "fecha_pedido": "2026-01-19",
   "fecha_llegada": "2026-01-26",
   "costo_estimado": 237.5,
   "estado": "Planificada"
  },
  {
   "codigo": "0130",
   "descripcion": "Malla recolectora (capacho) 1 x 0.70 m",
   "unidad": "Unidad",
   "cantidad": 30,
   "semana_pedido": 3,
   "semana_llegada": 5,
   "fecha_pedido": "2026-01-19",
   "fecha_llegada": "2026-02-02",
   "costo_estimado": 180.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 4,
   "semana_llegada": 5,
   "fecha_pedido": "2026-01-26",
   "fecha_llegada": "2026-02-02",
   "costo_estimado": 500.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0127",
   "descripcion": "Boya de reflote negra",
   "unidad": "Unidad",
   "cantidad": 20,
   "semana_pedido": 4,
   "semana_llegada": 6,
   "fecha_pedido": "2026-01-26",
   "fecha_llegada": "2026-02-09",
   "costo_estimado": 360.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 25,
   "semana_pedido": 4,
   "semana_llegada": 5,
   "fecha_pedido": "2026-01-26",
   "fecha_llegada": "2026-02-02",
   "costo_estimado": 237.5,
   "estado": "Planificada"
  },
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "cantidad": 100,
   "semana_pedido": 5,
   "semana_llegada": 6,
   "fecha_pedido": "2026-02-02",
   "fecha_llegada": "2026-02-09",
   "costo_estimado": 250.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0124",
   "descripcion": "Linterna L-02 malla mosquitera 2 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 5,
   "semana_llegada": 8,
   "fecha_pedido": "2026-02-02",
   "fecha_llegada": "2026-02-23",
   "costo_estimado": 5600.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 50,
   "semana_pedido": 5,
   "semana_llegada": 6,
   "fecha_pedido": "2026-02-02",
   "fecha_llegada": "2026-02-09",
   "costo_estimado": 475.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0125",
   "descripcion": "Linterna L-06 de 6 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 6,
   "semana_llegada": 9,
   "fecha_pedido": "2026-02-09",
   "fecha_llegada": "2026-03-02",
   "costo_estimado": 7000.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0127",
   "descripcion": "Boya de reflote negra",
   "unidad": "Unidad",
   "cantidad": 20,
   "semana_pedido": 6,
   "semana_llegada": 8,
   "fecha_pedido": "2026-02-09",
   "fecha_llegada": "2026-02-23",
   "costo_estimado": 360.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0130",
   "descripcion": "Malla recolectora (capacho) 1 x 0.70 m",
   "unidad": "Unidad",
   "cantidad": 30,
   "semana_pedido": 6,
   "semana_llegada": 8,
   "fecha_pedido": "2026-02-09",
   "fecha_llegada": "2026-02-23",
   "costo_estimado": 180.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 7,
   "semana_llegada": 8,
   "fecha_pedido": "2026-02-16",
   "fecha_llegada": "2026-02-23",
   "costo_estimado": 500.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0126",
   "descripcion": "Camiseta de malla Netlon 33 x 180 cm",
   "unidad": "Unidad",
   "cantidad": 250,
   "semana_pedido": 7,
   "semana_llegada": 9,
   "fecha_pedido": "2026-02-16",
   "fecha_llegada": "2026-03-02",
   "costo_estimado": 450.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0127",
   "descripcion": "Boya de reflote negra",
   "unidad": "Unidad",
   "cantidad": 20,
   "semana_pedido": 7,
   "semana_llegada": 9,
   "fecha_pedido": "2026-02-16",
   "fecha_llegada": "2026-03-02",
   "costo_estimado": 360.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 25,
   "semana_pedido": 7,
   "semana_llegada": 8,
   "fecha_pedido": "2026-02-16",
   "fecha_llegada": "2026-02-23",
   "costo_estimado": 237.5,
   "estado": "Planificada"
  },
  {
   "codigo": "0130",
   "descripcion": "Malla recolectora (capacho) 1 x 0.70 m",
   "unidad": "Unidad",
   "cantidad": 30,
   "semana_pedido": 7,
   "semana_llegada": 9,
   "fecha_pedido": "2026-02-16",
   "fecha_llegada": "2026-03-02",
   "costo_estimado": 180.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "cantidad": 100,
   "semana_pedido": 8,
   "semana_llegada": 9,
   "fecha_pedido": "2026-02-23",
   "fecha_llegada": "2026-03-02",
   "costo_estimado": 250.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0124",
   "descripcion": "Linterna L-02 malla mosquitera 2 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 8,
   "semana_llegada": 11,
   "fecha_pedido": "2026-02-23",
   "fecha_llegada": "2026-03-16",
   "costo_estimado": 5600.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 25,
   "semana_pedido": 8,
   "semana_llegada": 9,
   "fecha_pedido": "2026-02-23",
   "fecha_llegada": "2026-03-02",
   "costo_estimado": 237.5,
   "estado": "Planificada"
  },
  {
   "codigo": "0125",
   "descripcion": "Linterna L-06 de 6 m x 50 cm, 10 pisos",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 9,
   "semana_llegada": 12,
   "fecha_pedido": "2026-03-02",
   "fecha_llegada": "2026-03-23",
   "costo_estimado": 7000.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0127",
   "descripcion": "Boya de reflote negra",
   "unidad": "Unidad",
   "cantidad": 20,
   "semana_pedido": 9,
   "semana_llegada": 11,
   "fecha_pedido": "2026-03-02",
   "fecha_llegada": "2026-03-16",
   "costo_estimado": 360.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 25,
   "semana_pedido": 9,
   "semana_llegada": 10,
   "fecha_pedido": "2026-03-02",
   "fecha_llegada": "2026-03-09",
   "costo_estimado": 237.5,
   "estado": "Planificada"
  },
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 10,
   "semana_llegada": 11,
   "fecha_pedido": "2026-03-09",
   "fecha_llegada": "2026-03-16",
   "costo_estimado": 500.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0126",
   "descripcion": "Camiseta de malla Netlon 33 x 180 cm",
   "unidad": "Unidad",
   "cantidad": 250,
   "semana_pedido": 10,
   "semana_llegada": 12,
   "fecha_pedido": "2026-03-09",
   "fecha_llegada": "2026-03-23",
   "costo_estimado": 450.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 25,
   "semana_pedido": 10,
   "semana_llegada": 11,
   "fecha_pedido": "2026-03-09",
   "fecha_llegada": "2026-03-16",
   "costo_estimado": 237.5,
   "estado": "Planificada"
  },
  {
   "codigo": "0130",
   "descripcion": "Malla recolectora (capacho) 1 x 0.70 m",
   "unidad": "Unidad",
   "cantidad": 30,
   "semana_pedido": 10,
   "semana_llegada": 12,
   "fecha_pedido": "2026-03-09",
   "fecha_llegada": "2026-03-23",
   "costo_estimado": 180.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0123",
   "descripcion": "Bolsa colectora 90 x 30 cm",
   "unidad": "Unidad",
   "cantidad": 200,
   "semana_pedido": 11,
   "semana_llegada": 12,
   "fecha_pedido": "2026-03-16",
   "fecha_llegada": "2026-03-23",
   "costo_estimado": 500.0,
   "estado": "Planificada"
  },
  {
   "codigo": "0128",
   "descripcion": "Cabo de polipropileno (varios calibres)",
   "unidad": "Kilo",
   "cantidad": 25,
   "semana_pedido": 11,
   "semana_llegada": 12,
   "fecha_pedido": "2026-03-16",
   "fecha_llegada": "2026-03-23",
   "costo_estimado": 237.5,
   "estado": "Planificada"
  }
 ],
 "stock_final": [
  {
   "codigo": "0123",
   "saldo": 260,
   "costo_promedio": 2.6496,
   "valor": 688.91
  },
  {
   "codigo": "0124",
   "saldo": 40,
   "costo_promedio": 29.3357,
   "valor": 1173.43
  },
  {
   "codigo": "0125",
   "saldo": 64,
   "costo_promedio": 36.2759,
   "valor": 2321.66
  },
  {
   "codigo": "0126",
   "saldo": 426,
   "costo_promedio": 1.8369,
   "valor": 782.5
  },
  {
   "codigo": "0127",
   "saldo": 30,
   "costo_promedio": 18.7357,
   "valor": 562.07
  },
  {
   "codigo": "0128",
   "saldo": 59,
   "costo_promedio": 10.0585,
   "valor": 593.45
  },
  {
   "codigo": "0129",
   "saldo": 48,
   "costo_promedio": 14.0709,
   "valor": 675.4
  },
  {
   "codigo": "0130",
   "saldo": 42,
   "costo_promedio": 6.1731,
   "valor": 259.27
  }
 ],
 "kardex_movimientos": 121,
 "tiempos": [
  {
   "actividad": "Llenar el pedido de materiales",
   "actual": 5,
   "mejorado": 3,
   "cambio": "Formulario en el celular con lista de materiales"
  },
  {
   "actividad": "Llevar el vale al supervisor",
   "actual": 10,
   "mejorado": 0,
   "cambio": "Se elimina: el pedido llega solo"
  },
  {
   "actividad": "Espera y firma del supervisor",
   "actual": 8,
   "mejorado": 4,
   "cambio": "Aprobación con un botón en la app"
  },
  {
   "actividad": "Llevar el vale a almacén",
   "actual": 9,
   "mejorado": 0,
   "cambio": "Se elimina: almacén ve el pedido aprobado"
  },
  {
   "actividad": "Buscar stock en cuaderno / físico",
   "actual": 8,
   "mejorado": 1,
   "cambio": "Stock visible en el Kardex digital"
  },
  {
   "actividad": "Preparar los materiales",
   "actual": 7,
   "mejorado": 7,
   "cambio": "Igual (trabajo físico)"
  },
  {
   "actividad": "Registrar la salida a mano",
   "actual": 3,
   "mejorado": 1,
   "cambio": "El despacho descuenta el Kardex automáticamente"
  },
  {
   "actividad": "Entregar los materiales en muelle",
   "actual": 5,
   "mejorado": 5,
   "cambio": "Igual (trabajo físico)"
  }
 ],
 "tiempos_resumen": {
  "actual": 55,
  "mejorado": 21,
  "ahorro": 34,
  "mejora_pct": 0.6181818181818182
 },
 "beneficios": [
  {
   "area": "Tiempo administrativo de requerimientos",
   "actual": 1376.86,
   "mejorado": 525.71,
   "beneficio": 851.15
  },
  {
   "area": "Materiales de oficina",
   "actual": 385.0,
   "mejorado": 90.0,
   "beneficio": 295.0
  },
  {
   "area": "Horas de cuadrilla detenida esperando materiales",
   "actual": 1652.23,
   "mejorado": 344.22,
   "beneficio": 1308.02
  },
  {
   "area": "Sobreinventario y deterioro",
   "actual": 330.0,
   "mejorado": 0.0,
   "beneficio": 330.0
  }
 ],
 "beneficio_total": 2784.17,
 "beneficios_tesis": [
  {
   "area": "Reducción de tiempos administrativos",
   "actual": 1374,
   "mejorado": 523,
   "beneficio": 851
  },
  {
   "area": "Menor consumo de materiales de oficina",
   "actual": 385,
   "mejorado": 90,
   "beneficio": 295
  },
  {
   "area": "Tiempo de actividades operativas perdidas",
   "actual": 1653,
   "mejorado": 310,
   "beneficio": 1343
  },
  {
   "area": "Sobreinventario y deterioro",
   "actual": 330,
   "mejorado": 0,
   "beneficio": 330
  }
 ],
 "supuestos": {
  "sueldo_mensual": 1130.0,
  "cargas_sociales": 0.44,
  "horas_mes": 208.0,
  "requerimientos_semana": 4,
  "semanas_operativas": 48,
  "paradas_actual": 24,
  "paradas_mejorado": 5,
  "horas_por_parada": 2.2,
  "trabajadores_cuadrilla": 4,
  "oficina_actual": 385.0,
  "oficina_mejorado": 90.0,
  "sobreinventario": 330.0
 },
 "costo_hora": 7.8231,
 "evaluacion": [
  {
   "nombre": "A. Tesis original",
   "nota": "1 licencia, todo como inversión, sin costos de los años siguientes",
   "inversion": 1863.4,
   "costo_anual": 0.0,
   "beneficio_anual": 2819.0,
   "flujo_neto_anual": 2819.0,
   "flujos": [
    -1863.4,
    2819.0,
    2819.0,
    2819.0
   ],
   "van": 4907.36,
   "tir": 1.4039266519492757,
   "bc": 3.63,
   "bc_simple": 1.51,
   "payback_anios": 0.6610145441645974,
   "payback_meses": 7.9
  },
  {
   "nombre": "B. AppSheet corregido",
   "nota": "4 usuarios x S/ 37 al mes, energía e internet cada año",
   "inversion": 1100.0,
   "costo_anual": 2030.0,
   "beneficio_anual": 2784.17,
   "flujo_neto_anual": 754.17,
   "flujos": [
    -1100.0,
    754.17,
    754.17,
    754.17
   ],
   "van": 711.39,
   "tir": 0.4695936754472586,
   "bc": 1.12,
   "bc_simple": 2.53,
   "payback_anios": 1.458557089250434,
   "payback_meses": 17.5
  },
  {
   "nombre": "C. App propia sin licencias",
   "nota": "La app web de este proyecto o Google Sheets + Forms (gratis)",
   "inversion": 1100.0,
   "costo_anual": 254.0,
   "beneficio_anual": 2784.17,
   "flujo_neto_anual": 2530.17,
   "flujos": [
    -1100.0,
    2530.17,
    2530.17,
    2530.17
   ],
   "van": 4977.04,
   "tir": 2.232025436882127,
   "bc": 3.91,
   "bc_simple": 2.53,
   "payback_anios": 0.4347533960168684,
   "payback_meses": 5.2
  }
 ],
 "tasa": 0.12,
 "horizonte": 3,
 "revision": [
  {
   "donde": "% de mejora del tiempo",
   "tesis": "61.94%",
   "correcto": "61.82%",
   "porque": "(55 - 21) / 55; el 61.94% sale de usar horas redondeadas"
  },
  {
   "donde": "Costo de energía (Tabla 15)",
   "tesis": "S/ 140",
   "correcto": "S/ 144",
   "porque": "12 soles x 12 meses"
  },
  {
   "donde": "Total otros costos (Tabla 15)",
   "tesis": "S/ 250",
   "correcto": "S/ 254",
   "porque": "144 + 110"
  },
  {
   "donde": "Tabla 18 'Retorno de inversión'",
   "tesis": "0.66",
   "correcto": "0.66 años = 7 meses y 28 días",
   "porque": "Es el periodo de recuperación, no un retorno"
  },
  {
   "donde": "Causas que suman el 80% (Pareto)",
   "tesis": "80%",
   "correcto": "77.7%",
   "porque": "Las 6 primeras causas suman 77.7%"
  },
  {
   "donde": "Licencias AppSheet (Tabla 13)",
   "tesis": "1 licencia",
   "correcto": "4 licencias",
   "porque": "La usan operario, supervisor, almacén y planificación"
  }
 ],
 "pareto": [
  {
   "cod": 6,
   "causa": "No se calcula con precisión la cantidad de materiales",
   "puntaje": 41
  },
  {
   "cod": 7,
   "causa": "La falta de mejora mantiene errores y desperdicios",
   "puntaje": 39
  },
  {
   "cod": 5,
   "causa": "No hay verificación del inventario (sobrestock o faltantes)",
   "puntaje": 37
  },
  {
   "cod": 3,
   "causa": "El personal no está formado en herramientas como el MRP",
   "puntaje": 35
  },
  {
   "cod": 9,
   "causa": "El requerimiento de materiales se hace a mano",
   "puntaje": 35
  },
  {
   "cod": 1,
   "causa": "No hay un sistema digital que calcule los requerimientos",
   "puntaje": 33
  },
  {
   "cod": 2,
   "causa": "Producción y almacén no están conectados",
   "puntaje": 21
  },
  {
   "cod": 8,
   "causa": "El DOP existe pero no se aplica",
   "puntaje": 21
  },
  {
   "cod": 4,
   "causa": "No hay un responsable del requerimiento de materiales",
   "puntaje": 21
  }
 ]
};
