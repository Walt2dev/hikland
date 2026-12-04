// buildingPackData.js - Generado por tools/gen_building_pack.js. No editar a mano.
// 16 casas + 15 edificios low-poly para la seed torre-roja.

export const BUILDING_PACK = {
  "version": 1,
  "kind": "hikland.buildingpack",
  "id": "torre_roja_pack",
  "name": "Pack Torre Roja",
  "createdAt": "2026-12-03T03:21:27.287Z",
  "buildings": [
    {
      "id": "casa_rural_piedra",
      "name": "Casa rural de piedra",
      "category": "house",
      "biomes": [
        "countryside",
        "river_valley"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Muros",
          "position": [
            0,
            1.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            3,
            4
          ],
          "geometry": {},
          "material": {
            "key": "house_piedra",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            3.8,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.8,
            1.6,
            4.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.8,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            3,
            4
          ],
          "geometry": {
            "cols": 2,
            "rows": 2
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.02
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Chimenea",
          "position": [
            1.5,
            3.6,
            0.6
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.6,
            1.7,
            0.6
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 5.8,
        "d": 4.6
      },
      "height": 4.6
    },
    {
      "id": "casa_campo_encalada",
      "name": "Casa de campo encalada",
      "category": "house",
      "biomes": [
        "countryside",
        "river_valley"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Muros",
          "position": [
            0,
            1.6,
            -0.65
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3.2,
            4.5
          ],
          "geometry": {},
          "material": {
            "key": "house_artdeco",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            4.05,
            -0.65
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.8,
            1.7,
            5.1
          ],
          "geometry": {},
          "material": {
            "key": "urban_1920",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.9,
            -0.65
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3.2,
            4.5
          ],
          "geometry": {
            "cols": 3,
            "rows": 2
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            1.62
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Porche",
          "position": [
            0,
            0.1,
            2.25
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3.2,
            0.2,
            1.6
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            -1.4,
            1.3,
            2.75
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.22,
            2.4,
            0.22
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            1.4,
            1.3,
            2.75
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.22,
            2.4,
            0.22
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejadillo",
          "position": [
            0,
            2.9,
            2.3
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3.4,
            0.8,
            1.8
          ],
          "geometry": {},
          "material": {
            "key": "urban_1920",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.8,
        "d": 6.4
      },
      "height": 4.9
    },
    {
      "id": "casa_madera_cabin",
      "name": "Cabaña de madera",
      "category": "house",
      "biomes": [
        "countryside",
        "highland"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Muros",
          "position": [
            0,
            1.3,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.5,
            2.6,
            3.8
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            3.3,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.3,
            1.4,
            4.4
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.5,
            2.6,
            3.8
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            1.92
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Chimenea",
          "position": [
            -1.2,
            3,
            0.5
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.5,
            1.5,
            0.5
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 5.3,
        "d": 4.4
      },
      "height": 4
    },
    {
      "id": "casa_alpina_chalet",
      "name": "Chalet alpino",
      "category": "house",
      "biomes": [
        "cold_plateau",
        "highland"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Planta baja",
          "position": [
            0,
            1.4,
            -0.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            2.8,
            5
          ],
          "geometry": {},
          "material": {
            "key": "house_piedra",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Planta alta",
          "position": [
            0,
            3.9,
            -0.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.8,
            2.2,
            4.4
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            5.9,
            -0.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.2,
            1.8,
            4.8
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas bajas",
          "position": [
            0,
            1.6,
            -0.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            2.8,
            5
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas altas",
          "position": [
            0,
            3.9,
            -0.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.8,
            2.2,
            4.4
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.07
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Balcon",
          "position": [
            0,
            2.85,
            2.35
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.8,
            0.15,
            1.2
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Barandilla",
          "position": [
            0,
            3.55,
            2.9
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.4,
            0.08,
            0.08
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Chimenea",
          "position": [
            1.8,
            4.6,
            0.15
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.6,
            1.8,
            0.6
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6,
        "d": 5.9
      },
      "height": 6.8
    },
    {
      "id": "casa_nieve_tejado",
      "name": "Casa de nieve",
      "category": "house",
      "biomes": [
        "cold_plateau",
        "highland"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Muros",
          "position": [
            0,
            1.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            3,
            4.5
          ],
          "geometry": {},
          "material": {
            "key": "house_piedra",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "pyramid",
          "name": "Tejado",
          "position": [
            0,
            4.3,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.5,
            2.6,
            5.5
          ],
          "geometry": {},
          "material": {
            "key": "urban_racional",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.7,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            3,
            4.5
          ],
          "geometry": {
            "cols": 3,
            "rows": 2
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.27
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Chimenea",
          "position": [
            -1.5,
            3.5,
            0.5
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.5,
            1.4,
            0.5
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.5,
        "d": 5.5
      },
      "height": 5.6
    },
    {
      "id": "casa_arabe_patio",
      "name": "Casa de patio",
      "category": "house",
      "biomes": [
        "desert",
        "wasteland"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Cuerpo principal",
          "position": [
            0,
            1.5,
            -1.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3,
            3
          ],
          "geometry": {},
          "material": {
            "key": "house_piedra",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Ala lateral",
          "position": [
            -1.5,
            1.5,
            1.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            3,
            3
          ],
          "geometry": {},
          "material": {
            "key": "house_piedra",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            3.125,
            -0.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.2,
            0.25,
            3.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado ala",
          "position": [
            -1.5,
            3.12,
            1.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3.2,
            0.25,
            3.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "dome",
          "name": "Cupula",
          "position": [
            0,
            3.7,
            -1.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2.2,
            1.4,
            2.2
          ],
          "geometry": {
            "segments": 16
          },
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.6,
            -1.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3,
            3
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas ala",
          "position": [
            -1.5,
            1.6,
            1.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            3,
            3
          ],
          "geometry": {
            "cols": 1,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            -0.03
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.2,
        "d": 6.1
      },
      "height": 4.4
    },
    {
      "id": "casa_adobe_plana",
      "name": "Casa de adobe",
      "category": "house",
      "biomes": [
        "desert",
        "wasteland"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Planta baja",
          "position": [
            0,
            1.4,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            2.8,
            5
          ],
          "geometry": {},
          "material": {
            "key": "house_piedra",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Planta alta",
          "position": [
            -0.5,
            3.9,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            2.2,
            4
          ],
          "geometry": {},
          "material": {
            "key": "house_piedra",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            5.11,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.2,
            0.22,
            4.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas bajas",
          "position": [
            0,
            1.5,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            2.8,
            5
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas altas",
          "position": [
            -0.5,
            3.9,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            2.2,
            4
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.473
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 5.5,
        "d": 5.095
      },
      "height": 5.22
    },
    {
      "id": "casa_ladrillo_dos_pisos",
      "name": "Casa de ladrillo",
      "category": "house",
      "biomes": [
        "countryside",
        "river_valley",
        "urban_coast"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Planta baja",
          "position": [
            0,
            1.4,
            -0.3
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.8,
            4
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Planta alta",
          "position": [
            0,
            4,
            -0.3
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.4,
            4
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            6.1,
            -0.3
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.8,
            1.8,
            4.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas bajas",
          "position": [
            0,
            1.5,
            -0.3
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.8,
            4
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas altas",
          "position": [
            0,
            4,
            -0.3
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.4,
            4
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            1.72
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Balcon",
          "position": [
            0,
            2.85,
            2.1
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.4,
            0.15,
            1
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 5.8,
        "d": 5.2
      },
      "height": 7
    },
    {
      "id": "casa_moderna_cubo",
      "name": "Casa moderna cubo",
      "category": "house",
      "biomes": [
        "urban_coast",
        "countryside"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Planta baja",
          "position": [
            0,
            1.7,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3.4,
            5
          ],
          "geometry": {},
          "material": {
            "key": "house_moderna",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Volumen alto",
          "position": [
            -0.75,
            4.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.5,
            2.4,
            5
          ],
          "geometry": {},
          "material": {
            "key": "house_moderna",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            3.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.2,
            0.2,
            5.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado alto",
          "position": [
            -0.75,
            5.92,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.7,
            0.2,
            5.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas bajas",
          "position": [
            0,
            1.7,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3.4,
            5
          ],
          "geometry": {
            "cols": 4,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas altas",
          "position": [
            -0.75,
            4.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.5,
            2.4,
            5
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.52
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.2,
        "d": 5.2
      },
      "height": 6.02
    },
    {
      "id": "casa_moderna_L",
      "name": "Casa moderna en L",
      "category": "house",
      "biomes": [
        "urban_coast",
        "cold_plateau"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Cuerpo principal",
          "position": [
            0,
            1.7,
            -1.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3.4,
            4
          ],
          "geometry": {},
          "material": {
            "key": "house_moderna",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Ala",
          "position": [
            1.5,
            1.7,
            1.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            3.4,
            3
          ],
          "geometry": {},
          "material": {
            "key": "house_moderna",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            3.5,
            -0.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.2,
            0.2,
            4.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado ala",
          "position": [
            1.5,
            3.5,
            1.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3.2,
            0.2,
            3.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.7,
            -1.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3.4,
            4
          ],
          "geometry": {
            "cols": 4,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas ala",
          "position": [
            1.5,
            1.7,
            1.45
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            3.4,
            3
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            0.97
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.2,
        "d": 6.1
      },
      "height": 3.6
    },
    {
      "id": "casa_adosada_terraza",
      "name": "Casa adosada con terraza",
      "category": "house",
      "biomes": [
        "urban_coast"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Vivienda",
          "position": [
            0,
            1.8,
            -0.75
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            3.6,
            6
          ],
          "geometry": {},
          "material": {
            "key": "urban_2000",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            3.725,
            -0.75
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.2,
            0.25,
            6.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Terraza",
          "position": [
            0,
            0.1,
            3.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            0.2,
            1.6
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Barandilla",
          "position": [
            0,
            1,
            3.8
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            0.08,
            0.08
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Poste",
          "position": [
            -1.9,
            0.55,
            3.8
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.06,
            0.9,
            0.06
          ],
          "geometry": {
            "segments": 5
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Poste",
          "position": [
            1.9,
            0.55,
            3.8
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.06,
            0.9,
            0.06
          ],
          "geometry": {
            "segments": 5
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.9,
            -0.75
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            3.6,
            6
          ],
          "geometry": {
            "cols": 2,
            "rows": 2
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.27
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 4.2,
        "d": 7.7
      },
      "height": 3.85
    },
    {
      "id": "casa_tropical_palafito",
      "name": "Palafito tropical",
      "category": "house",
      "biomes": [
        "tropical_coast"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "cylinder",
          "name": "Pilar",
          "position": [
            -2,
            0.7,
            -2.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.18,
            1.4,
            0.18
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Pilar",
          "position": [
            2,
            0.7,
            -2.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.18,
            1.4,
            0.18
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Pilar",
          "position": [
            -2,
            0.7,
            1.35
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.18,
            1.4,
            0.18
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Pilar",
          "position": [
            2,
            0.7,
            1.35
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.18,
            1.4,
            0.18
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Vivienda",
          "position": [
            0,
            2.7,
            -0.35
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.6,
            4
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            4.7,
            -0.35
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.8,
            1.4,
            4.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Porche",
          "position": [
            0,
            1.4,
            2.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            0.15,
            1.2
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            2.7,
            -0.35
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.6,
            4
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            2.3,
            1.67
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.6,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 5.8,
        "d": 5.3
      },
      "height": 5.4
    },
    {
      "id": "casa_tropical_palma",
      "name": "Casa de palma",
      "category": "house",
      "biomes": [
        "tropical_coast"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Muros",
          "position": [
            0,
            1.4,
            -0.525
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            2.8,
            4.5
          ],
          "geometry": {},
          "material": {
            "key": "urban_actual",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "pyramid",
          "name": "Tejado",
          "position": [
            0,
            3.9,
            -0.525
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.5,
            2.2,
            5.5
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Veranda",
          "position": [
            0,
            0.08,
            2.425
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            0.15,
            1.4
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            -2,
            1.2,
            2.975
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.2,
            2.4,
            0.2
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            0,
            1.2,
            2.975
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.2,
            2.4,
            0.2
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            2,
            1.2,
            2.975
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.2,
            2.4,
            0.2
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejadillo",
          "position": [
            0,
            2.5,
            2.475
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.7,
            0.6,
            1.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.5,
            -0.525
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            2.8,
            4.5
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            1.745
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.5,
        "d": 6.55
      },
      "height": 5
    },
    {
      "id": "casa_sagrada_piedra",
      "name": "Casa sagrada",
      "category": "house",
      "biomes": [
        "sacred",
        "highland"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Muros",
          "position": [
            -0.1,
            1.8,
            0.1
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            3.6,
            5
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "pyramid",
          "name": "Tejado",
          "position": [
            -0.1,
            4.7,
            0.1
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.8,
            2.2,
            5.8
          ],
          "geometry": {},
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Torre",
          "position": [
            2.1,
            2.3,
            -2.1
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.4,
            4.6,
            1.4
          ],
          "geometry": {
            "segments": 8
          },
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cone",
          "name": "Cubierta torre",
          "position": [
            2.1,
            5.3,
            -2.1
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.8,
            1.4,
            1.8
          ],
          "geometry": {
            "segments": 8
          },
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            -0.1,
            1.8,
            0.1
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            3.6,
            5
          ],
          "geometry": {
            "cols": 2,
            "rows": 2
          },
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.3
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            -0.1,
            0.9,
            2.62
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6,
        "d": 6
      },
      "height": 6
    },
    {
      "id": "casa_ermita",
      "name": "Ermita",
      "category": "house",
      "biomes": [
        "sacred",
        "countryside",
        "highland"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Nave",
          "position": [
            -0.3,
            1.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            3.2,
            6
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            -0.3,
            4.1,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.8,
            1.8,
            6.6
          ],
          "geometry": {},
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Campanario",
          "position": [
            2,
            2.5,
            2.5
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.4,
            5,
            1.4
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "pyramid",
          "name": "Tejado",
          "position": [
            -0.3,
            5.8,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.8,
            1.6,
            1.8
          ],
          "geometry": {},
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            -0.3,
            1.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            3.2,
            6
          ],
          "geometry": {
            "cols": 1,
            "rows": 2
          },
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.27999999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            -0.3,
            0.9,
            3.02
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 5.4,
        "d": 6.6
      },
      "height": 6.6
    },
    {
      "id": "casa_fluvial",
      "name": "Casa fluvial",
      "category": "house",
      "biomes": [
        "river_valley",
        "countryside"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Basamento",
          "position": [
            0,
            0.3,
            -0.85
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            0.6,
            4
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Muros",
          "position": [
            0,
            2,
            -0.85
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            2.8,
            4
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            4.15,
            -0.85
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.3,
            1.5,
            4.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            2,
            -0.85
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            2.8,
            4
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.24499999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            1.5,
            1.17
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Muelle",
          "position": [
            0,
            0.075,
            2.15
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            0.15,
            2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.3,
        "d": 6.3
      },
      "height": 4.9
    },
    {
      "id": "torre_clasica",
      "name": "Torre clasica",
      "category": "tower",
      "biomes": [
        "urban_coast",
        "sacred"
      ],
      "weight": 0.9,
      "parts": [
        {
          "type": "box",
          "name": "Cuerpo",
          "position": [
            0,
            6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            12,
            6
          ],
          "geometry": {},
          "material": {
            "key": "urban_actual",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Corona",
          "position": [
            0,
            13,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2,
            5
          ],
          "geometry": {},
          "material": {
            "key": "urban_actual",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "pyramid",
          "name": "Tejado",
          "position": [
            0,
            14.8,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.6,
            1.6,
            5.6
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Fachada",
          "position": [
            0,
            6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            11,
            6
          ],
          "geometry": {
            "cols": 3,
            "rows": 8
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.13999999999999999
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Corona",
          "position": [
            0,
            13,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            1.6,
            5
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.175
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Antena",
          "position": [
            0,
            17.1,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.2,
            3,
            0.2
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6,
        "d": 6
      },
      "height": 18.6
    },
    {
      "id": "torre_cristal",
      "name": "Torre de cristal",
      "category": "tower",
      "biomes": [
        "urban_coast",
        "highland"
      ],
      "weight": 0.8,
      "parts": [
        {
          "type": "box",
          "name": "Basamento",
          "position": [
            0,
            0.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            1,
            6
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Fuste",
          "position": [
            0,
            8.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            16,
            5
          ],
          "geometry": {
            "segments": 12
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "dome",
          "name": "Cupula",
          "position": [
            0,
            16.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            4,
            6
          ],
          "geometry": {
            "segments": 16
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            8.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            14,
            5
          ],
          "geometry": {
            "cols": 4,
            "rows": 8
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#bfe8ff",
            "emissiveIntensity": 0.21
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6,
        "d": 6
      },
      "height": 18.5
    },
    {
      "id": "torre_oficinas",
      "name": "Torre de oficinas",
      "category": "tower",
      "biomes": [
        "urban_coast",
        "highland",
        "cold_plateau"
      ],
      "weight": 0.9,
      "parts": [
        {
          "type": "box",
          "name": "Cuerpo bajo",
          "position": [
            0,
            4.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            7,
            9,
            6
          ],
          "geometry": {},
          "material": {
            "key": "urban_2000",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Cuerpo alto",
          "position": [
            0,
            12.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            7,
            5
          ],
          "geometry": {},
          "material": {
            "key": "urban_actual",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Corona",
          "position": [
            0,
            16.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            1,
            5.5
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Fachada baja",
          "position": [
            0,
            4.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            7,
            8,
            6
          ],
          "geometry": {
            "cols": 4,
            "rows": 5
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.175
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Fachada alta",
          "position": [
            0,
            12.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.5,
            6,
            5
          ],
          "geometry": {
            "cols": 3,
            "rows": 4
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.175
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Antena",
          "position": [
            0,
            18.25,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.18,
            2.5,
            0.18
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 7,
        "d": 6
      },
      "height": 19.5
    },
    {
      "id": "rascacielos_artdeco",
      "name": "Rascacielos art deco",
      "category": "tower",
      "biomes": [
        "urban_coast"
      ],
      "weight": 0.6,
      "parts": [
        {
          "type": "box",
          "name": "Nivel 1",
          "position": [
            0,
            5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            10,
            6
          ],
          "geometry": {},
          "material": {
            "key": "house_artdeco",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Nivel 2",
          "position": [
            0,
            14,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            8,
            5
          ],
          "geometry": {},
          "material": {
            "key": "house_artdeco",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Nivel 3",
          "position": [
            0,
            21,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            6,
            4
          ],
          "geometry": {},
          "material": {
            "key": "house_artdeco",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Nivel 4",
          "position": [
            0,
            25.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            3,
            3
          ],
          "geometry": {},
          "material": {
            "key": "house_artdeco",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "pyramid",
          "name": "Tejado",
          "position": [
            0,
            27.8,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3.6,
            1.6,
            3.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_actual",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Fachada 1",
          "position": [
            0,
            5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            9,
            6
          ],
          "geometry": {
            "cols": 3,
            "rows": 7
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffe0b0",
            "emissiveIntensity": 0.175
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Fachada 2",
          "position": [
            0,
            14,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            7,
            5
          ],
          "geometry": {
            "cols": 3,
            "rows": 5
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffe0b0",
            "emissiveIntensity": 0.175
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Fachada 3",
          "position": [
            0,
            21,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            5,
            4
          ],
          "geometry": {
            "cols": 2,
            "rows": 4
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffe0b0",
            "emissiveIntensity": 0.175
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6,
        "d": 6
      },
      "height": 28.6
    },
    {
      "id": "tienda_esquina",
      "name": "Tienda de esquina",
      "category": "shop",
      "biomes": [
        "urban_coast",
        "countryside"
      ],
      "weight": 1,
      "parts": [
        {
          "type": "box",
          "name": "Local",
          "position": [
            0,
            1.6,
            -0.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3.2,
            5
          ],
          "geometry": {},
          "material": {
            "key": "urban_moderno",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Cornisa",
          "position": [
            0,
            3.35,
            -0.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.4,
            0.3,
            5.4
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Toldo",
          "position": [
            0,
            2.5,
            2.35
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.6,
            0.5,
            1.8
          ],
          "geometry": {},
          "material": {
            "key": "torre_roja",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Escaparate",
          "position": [
            0,
            1.6,
            -0.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3,
            5
          ],
          "geometry": {
            "cols": 4,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffddaa",
            "emissiveIntensity": 0.3
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            1.97
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Rotulo",
          "position": [
            0,
            3.75,
            2
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            0.6,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc66",
            "emissiveIntensity": 1.2
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.6,
        "d": 6.5
      },
      "height": 4.05
    },
    {
      "id": "mercado",
      "name": "Mercado cubierto",
      "category": "shop",
      "biomes": [
        "countryside",
        "urban_coast",
        "river_valley"
      ],
      "weight": 0.7,
      "parts": [
        {
          "type": "box",
          "name": "Plataforma",
          "position": [
            0,
            0.15,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8,
            0.3,
            6
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Muro trasero",
          "position": [
            0,
            1.5,
            -2.85
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8,
            3,
            0.3
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Muro lateral",
          "position": [
            -3.85,
            1.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.3,
            3,
            5.4
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Muro lateral",
          "position": [
            3.85,
            1.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.3,
            3,
            5.4
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Pilar",
          "position": [
            -3.6,
            1.5,
            2.6
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.25,
            3,
            0.25
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Pilar",
          "position": [
            3.6,
            1.5,
            2.6
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.25,
            3,
            0.25
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            3.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8.6,
            1.2,
            6.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puesto",
          "position": [
            -2,
            0.75,
            0.4
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.6,
            0.9,
            1.2
          ],
          "geometry": {},
          "material": {
            "key": "urban_moderno",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puesto",
          "position": [
            0,
            0.75,
            0.4
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.6,
            0.9,
            1.2
          ],
          "geometry": {},
          "material": {
            "key": "urban_moderno",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puesto",
          "position": [
            2,
            0.75,
            0.4
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.6,
            0.9,
            1.2
          ],
          "geometry": {},
          "material": {
            "key": "urban_moderno",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 8.6,
        "d": 6.6
      },
      "height": 4.2
    },
    {
      "id": "posada",
      "name": "Posada",
      "category": "shop",
      "biomes": [
        "countryside",
        "river_valley",
        "tropical_coast"
      ],
      "weight": 0.7,
      "parts": [
        {
          "type": "box",
          "name": "Planta baja",
          "position": [
            0,
            1.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3,
            5
          ],
          "geometry": {},
          "material": {
            "key": "urban_1920",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Planta alta",
          "position": [
            0,
            4.2,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            2.4,
            5
          ],
          "geometry": {},
          "material": {
            "key": "urban_1920",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            6.2,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6.8,
            1.6,
            5.6
          ],
          "geometry": {},
          "material": {
            "key": "urban_ladrillo",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas bajas",
          "position": [
            0,
            1.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            3,
            5
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffddaa",
            "emissiveIntensity": 0.3
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas altas",
          "position": [
            0,
            4.2,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            6,
            2.4,
            5
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffddaa",
            "emissiveIntensity": 0.3
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.52
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Rotulo",
          "position": [
            1.5,
            3.4,
            2.55
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2.2,
            0.5,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "torre_roja",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc66",
            "emissiveIntensity": 0.8
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 6.8,
        "d": 5.6
      },
      "height": 7
    },
    {
      "id": "almacen",
      "name": "Almacen",
      "category": "shop",
      "biomes": [
        "wasteland",
        "urban_coast",
        "countryside"
      ],
      "weight": 0.8,
      "parts": [
        {
          "type": "box",
          "name": "Nave",
          "position": [
            0,
            2.25,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8,
            4.5,
            6
          ],
          "geometry": {},
          "material": {
            "key": "urban_racional",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            4.625,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8.4,
            0.25,
            6.4
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            2.2,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8,
            4,
            6
          ],
          "geometry": {
            "cols": 5,
            "rows": 2
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#cfe0ff",
            "emissiveIntensity": 0.12249999999999998
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            1.6,
            3.02
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2.6,
            3.2,
            0.2
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#2a2a2a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 8.4,
        "d": 6.4
      },
      "height": 4.75
    },
    {
      "id": "fabrica",
      "name": "Fabrica",
      "category": "civic",
      "biomes": [
        "wasteland",
        "urban_coast"
      ],
      "weight": 0.6,
      "parts": [
        {
          "type": "box",
          "name": "Nave",
          "position": [
            0,
            2.5,
            -0.06
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            9,
            5,
            7
          ],
          "geometry": {},
          "material": {
            "key": "urban_1970",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Diente de sierra",
          "position": [
            -3,
            5.5,
            -0.06
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            1,
            6.8
          ],
          "geometry": {},
          "material": {
            "key": "urban_racional",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Diente de sierra",
          "position": [
            0,
            5.5,
            -0.06
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            1,
            6.8
          ],
          "geometry": {},
          "material": {
            "key": "urban_racional",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Diente de sierra",
          "position": [
            3,
            5.5,
            -0.06
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            1,
            6.8
          ],
          "geometry": {},
          "material": {
            "key": "urban_racional",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Chimenea",
          "position": [
            3.5,
            3.5,
            -1.06
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1,
            7,
            1
          ],
          "geometry": {
            "segments": 8
          },
          "material": {
            "key": "torre_roja",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            2.5,
            -0.06
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            9,
            4,
            7
          ],
          "geometry": {
            "cols": 5,
            "rows": 3
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.13999999999999999
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            1.5,
            3.46
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2,
            3,
            0.2
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#2a2a2a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 9,
        "d": 7.12
      },
      "height": 7
    },
    {
      "id": "ayuntamiento",
      "name": "Ayuntamiento",
      "category": "civic",
      "biomes": [
        "sacred",
        "urban_coast",
        "countryside",
        "cold_plateau"
      ],
      "weight": 0.8,
      "parts": [
        {
          "type": "box",
          "name": "Edificio",
          "position": [
            0,
            2,
            -0.125
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8,
            4,
            6
          ],
          "geometry": {},
          "material": {
            "key": "house_artdeco",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Torre central",
          "position": [
            0,
            3.5,
            -0.125
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2.5,
            7,
            2.5
          ],
          "geometry": {},
          "material": {
            "key": "house_artdeco",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "dome",
          "name": "Cupula",
          "position": [
            0,
            7,
            -0.125
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3,
            2,
            3
          ],
          "geometry": {
            "segments": 16
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            -2.8,
            2,
            2.975
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.3,
            4,
            0.3
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            -1,
            2,
            2.975
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.3,
            4,
            0.3
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            1,
            2,
            2.975
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.3,
            4,
            0.3
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Columna",
          "position": [
            2.8,
            2,
            2.975
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.3,
            4,
            0.3
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Fachada",
          "position": [
            0,
            2,
            -0.125
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            8,
            4,
            6
          ],
          "geometry": {
            "cols": 4,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffe0b0",
            "emissiveIntensity": 0.21
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Torre",
          "position": [
            0,
            3.5,
            -0.125
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2.5,
            6,
            2.5
          ],
          "geometry": {
            "cols": 1,
            "rows": 4
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffe0b0",
            "emissiveIntensity": 0.21
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            1.2,
            2.925
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.4,
            2.4,
            0.2
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 8,
        "d": 6.25
      },
      "height": 8
    },
    {
      "id": "escuela",
      "name": "Escuela",
      "category": "civic",
      "biomes": [
        "countryside",
        "urban_coast",
        "cold_plateau"
      ],
      "weight": 0.8,
      "parts": [
        {
          "type": "box",
          "name": "Edificio",
          "position": [
            0,
            1.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            10,
            3.2,
            4.5
          ],
          "geometry": {},
          "material": {
            "key": "urban_2000",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            3.325,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            10.4,
            0.25,
            4.9
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.7,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            10,
            3,
            4.5
          ],
          "geometry": {
            "cols": 6,
            "rows": 2
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#dff0ff",
            "emissiveIntensity": 0.1575
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            -3,
            1.2,
            2.32
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.2,
            2.4,
            0.2
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Asta",
          "position": [
            4,
            2,
            2.1
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.08,
            4,
            0.08
          ],
          "geometry": {
            "segments": 5
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 10.4,
        "d": 4.9
      },
      "height": 4
    },
    {
      "id": "clinica",
      "name": "Clinica",
      "category": "civic",
      "biomes": [
        "urban_coast",
        "highland",
        "cold_plateau"
      ],
      "weight": 0.7,
      "parts": [
        {
          "type": "box",
          "name": "Planta baja",
          "position": [
            0,
            1.7,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            7,
            3.4,
            5
          ],
          "geometry": {},
          "material": {
            "key": "house_moderna",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Planta alta",
          "position": [
            0,
            4.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.4,
            4
          ],
          "geometry": {},
          "material": {
            "key": "house_moderna",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado",
          "position": [
            0,
            3.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            7.2,
            0.2,
            5.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Tejado alto",
          "position": [
            0,
            5.92,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.2,
            0.2,
            4.2
          ],
          "geometry": {},
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.7,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            7,
            3.4,
            5
          ],
          "geometry": {
            "cols": 4,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#e8f4ff",
            "emissiveIntensity": 0.21
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas altas",
          "position": [
            0,
            4.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5,
            2.4,
            4
          ],
          "geometry": {
            "cols": 3,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#e8f4ff",
            "emissiveIntensity": 0.21
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Cruz vertical",
          "position": [
            0,
            4.6,
            2.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.5,
            1.6,
            0.1
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#ff3333",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ff0000",
            "emissiveIntensity": 1.4
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Cruz horizontal",
          "position": [
            0,
            4.6,
            2.05
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.6,
            0.5,
            0.1
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#ff3333",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ff0000",
            "emissiveIntensity": 1.4
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            0.9,
            2.52
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 7.2,
        "d": 5.2
      },
      "height": 6.02
    },
    {
      "id": "capilla",
      "name": "Capilla",
      "category": "civic",
      "biomes": [
        "sacred",
        "highland",
        "countryside"
      ],
      "weight": 0.7,
      "parts": [
        {
          "type": "box",
          "name": "Nave",
          "position": [
            0,
            1.9,
            -0.348
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.5,
            3.5,
            7
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "wedge",
          "name": "Tejado",
          "position": [
            0,
            4.65,
            -0.348
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            5.3,
            2,
            7.6
          ],
          "geometry": {},
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Campanario",
          "position": [
            0,
            2.65,
            3.253
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            1.6,
            5,
            1.6
          ],
          "geometry": {},
          "material": {
            "key": "castle_wall",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "pyramid",
          "name": "Tejado",
          "position": [
            0,
            6.05,
            -0.348
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2,
            1.8,
            2
          ],
          "geometry": {},
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            1.75,
            -0.348
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4.5,
            3.5,
            7
          ],
          "geometry": {
            "cols": 1,
            "rows": 3
          },
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffcc88",
            "emissiveIntensity": 0.27999999999999997
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            1.35,
            4.073
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.8,
            2.4,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 5.3,
        "d": 8.295
      },
      "height": 6.95
    },
    {
      "id": "estacion_radio",
      "name": "Estacion de radio",
      "category": "civic",
      "biomes": [
        "sacred",
        "highland",
        "cold_plateau"
      ],
      "weight": 0.5,
      "parts": [
        {
          "type": "box",
          "name": "Base",
          "position": [
            -0.35,
            1.5,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            3,
            4
          ],
          "geometry": {},
          "material": {
            "key": "urban_racional",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Antena",
          "position": [
            -0.35,
            8,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.25,
            10,
            0.25
          ],
          "geometry": {
            "segments": 6
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "dome",
          "name": "Antena parabólica",
          "position": [
            1.25,
            4,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2.2,
            1.6,
            2.2
          ],
          "geometry": {
            "segments": 16
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            -0.35,
            1.5,
            -0.048
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            3,
            4
          ],
          "geometry": {
            "cols": 2,
            "rows": 1
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#cfe0ff",
            "emissiveIntensity": 0.21
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            -0.35,
            0.9,
            1.973
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.9,
            1.8,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 4.7,
        "d": 4.095
      },
      "height": 13
    },
    {
      "id": "faro",
      "name": "Faro",
      "category": "civic",
      "biomes": [
        "tropical_coast",
        "urban_coast"
      ],
      "weight": 0.5,
      "parts": [
        {
          "type": "cylinder",
          "name": "Base",
          "position": [
            0,
            1,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            2,
            4
          ],
          "geometry": {
            "segments": 12
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Torre",
          "position": [
            0,
            6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3.2,
            8,
            3.2
          ],
          "geometry": {
            "segments": 12
          },
          "material": {
            "key": "castle_tower",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "cylinder",
          "name": "Galeria",
          "position": [
            0,
            10.5,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            4,
            1,
            4
          ],
          "geometry": {
            "segments": 12
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Linterna",
          "position": [
            0,
            11.8,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2,
            1.6,
            2
          ],
          "geometry": {},
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffee88",
            "emissiveIntensity": 1.6
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "dome",
          "name": "Cubierta",
          "position": [
            0,
            12.6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            2.6,
            1.4,
            2.6
          ],
          "geometry": {
            "segments": 16
          },
          "material": {
            "key": "concrete",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "windows",
          "name": "Ventanas",
          "position": [
            0,
            6,
            0
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            3.2,
            7,
            3.2
          ],
          "geometry": {
            "cols": 1,
            "rows": 3
          },
          "material": {
            "key": "torre_cristal",
            "color": "#ffffff",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#ffe0a0",
            "emissiveIntensity": 0.175
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        },
        {
          "type": "box",
          "name": "Puerta",
          "position": [
            0,
            1,
            1.62
          ],
          "rotation": [
            0,
            0,
            0
          ],
          "scale": [
            0.8,
            2,
            0.15
          ],
          "geometry": {},
          "material": {
            "key": "custom",
            "color": "#33241a",
            "metalness": 0.05,
            "roughness": 0.85,
            "emissive": "#000000",
            "emissiveIntensity": 0
          },
          "flags": {
            "castShadow": true,
            "receiveShadow": true,
            "collider": false
          }
        }
      ],
      "footprint": {
        "w": 4,
        "d": 4
      },
      "height": 13.3
    }
  ]
};
