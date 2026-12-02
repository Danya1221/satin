BEGIN;

-- Official manufacturer photos and specifications. Prices and stock can be filled from the shop's inventory.
CREATE TEMP TABLE quantumm_catalog_additions ON COMMIT DROP AS
SELECT *
FROM jsonb_to_recordset($catalog$
[
  {
    "slug": "samsung-oled-s95f",
    "name": "Samsung OLED S95F",
    "brand": "Samsung",
    "category": "tv",
    "short_description": "Антибликовый OLED-телевизор с глубоким чёрным и поддержкой игровых режимов до 165 Гц.",
    "characteristics": "Экран: 55″ OLED, 3840 × 2160\nЧастота обновления: 120 Гц, до 165 Гц в поддерживаемых режимах\nПроцессор: NQ4 AI Gen3\nHDR: OLED HDR Pro, HDR10+\nSmart TV: Tizen\nКод модели: QE55S95FAUXRU",
    "photos": [
      "https://images.samsung.com/is/image/samsung/p6pim/ru/qe55s95fauxru/gallery/ru-oled-s95f-qe55s95fauxru-546263081?$1164_776_PNG$",
      "https://images.samsung.com/is/image/samsung/p6pim/ru/qe55s95fauxru/gallery/ru-oled-s95f-qe55s95fauxru-thumb-546263073?$1164_776_PNG$"
    ],
    "variants": [
      {
        "key": "55",
        "memory": "55″",
        "color": "",
        "hex": "",
        "photos": [
          "https://images.samsung.com/is/image/samsung/p6pim/ru/qe55s95fauxru/gallery/ru-oled-s95f-qe55s95fauxru-546263081?$1164_776_PNG$",
          "https://images.samsung.com/is/image/samsung/p6pim/ru/qe55s95fauxru/gallery/ru-oled-s95f-qe55s95fauxru-thumb-546263073?$1164_776_PNG$"
        ],
        "part": "QE55S95FAUXRU"
      }
    ]
  },
  {
    "slug": "samsung-neo-qled-qn90f",
    "name": "Samsung Neo QLED QN90F",
    "brand": "Samsung",
    "category": "tv",
    "short_description": "Телевизор с подсветкой Mini LED и антибликовым экраном для светлой комнаты.",
    "characteristics": "Экран: 65″ Neo QLED Mini LED, 3840 × 2160\nЧастота обновления: до 165 Гц в поддерживаемых режимах\nПроцессор: NQ4 AI Gen3\nHDR: HDR10+\nSmart TV: Tizen\nКод модели: QE65QN90FAUXRU",
    "photos": [
      "https://images.samsung.com/is/image/samsung/p6pim/ru/qe65qn90fauxru/gallery/ru-qled-qn90f-qe65qn90fauxru-546270766?$1164_776_PNG$",
      "https://images.samsung.com/is/image/samsung/p6pim/ru/qe65qn90fauxru/gallery/ru-qled-qn90f-qe65qn90fauxru-thumb-546270758?$1164_776_PNG$"
    ],
    "variants": [
      {
        "key": "65",
        "memory": "65″",
        "color": "",
        "hex": "",
        "photos": [
          "https://images.samsung.com/is/image/samsung/p6pim/ru/qe65qn90fauxru/gallery/ru-qled-qn90f-qe65qn90fauxru-546270766?$1164_776_PNG$",
          "https://images.samsung.com/is/image/samsung/p6pim/ru/qe65qn90fauxru/gallery/ru-qled-qn90f-qe65qn90fauxru-thumb-546270758?$1164_776_PNG$"
        ],
        "part": "QE65QN90FAUXRU"
      }
    ]
  },
  {
    "slug": "lg-oled-c5",
    "name": "LG OLED C5",
    "brand": "LG",
    "category": "tv",
    "short_description": "4K OLED-телевизор с Dolby Vision и регулируемой частотой до 144 Гц.",
    "characteristics": "Экран: 55″ или 65″ OLED evo, 3840 × 2160\nЧастота обновления: 120 Гц, VRR до 144 Гц\nПроцессор: α9 AI Gen8\nHDR: Dolby Vision, HDR10, HLG\nSmart TV: webOS 25\nКоды моделей: OLED55C5RLA, OLED65C5RLA",
    "photos": [
      "https://www.lg.com/ru/images/televisions/md07605612/gallery/medium02.jpg",
      "https://www.lg.com/ru/images/televisions/md07605612/gallery/medium03.jpg"
    ],
    "variants": [
      {
        "key": "55",
        "memory": "55″",
        "color": "",
        "hex": "",
        "photos": [
          "https://www.lg.com/ru/images/televisions/md07605612/gallery/medium02.jpg",
          "https://www.lg.com/ru/images/televisions/md07605612/gallery/medium03.jpg"
        ],
        "part": "OLED55C5RLA"
      },
      {
        "key": "65",
        "memory": "65″",
        "color": "",
        "hex": "",
        "photos": [
          "https://www.lg.com/ru/images/televisions/md07605632/gallery/medium02.jpg",
          "https://www.lg.com/ru/images/televisions/md07605632/gallery/medium03.jpg"
        ],
        "part": "OLED65C5RLA"
      }
    ]
  },
  {
    "slug": "xiaomi-tv-a-pro-2025",
    "name": "Xiaomi TV A Pro 2025",
    "brand": "Xiaomi",
    "category": "tv",
    "short_description": "Доступный 4K QLED-телевизор с Google TV и поддержкой HDR10.",
    "characteristics": "Экран: 55″ или 65″ QLED, 3840 × 2160\nЧастота обновления: 60 Гц\nHDR: HDR10, HLG\nЗвук: 2 × 10 Вт\nSmart TV: Google TV\nБеспроводная связь: Wi‑Fi, Bluetooth",
    "photos": [
      "https://i02.appmifile.com/847_operatorx_operatorx_opx/25/04/2024/baee3842f8cbe7960087f953c1a0e69d.png?thumb=1&w=960&f=webp&q=85",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-tv-a-pro-55-2025/PC/tv55-back.png?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "55",
        "memory": "55″",
        "color": "",
        "hex": "",
        "photos": [
          "https://i02.appmifile.com/847_operatorx_operatorx_opx/25/04/2024/baee3842f8cbe7960087f953c1a0e69d.png?thumb=1&w=960&f=webp&q=85",
          "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-tv-a-pro-55-2025/PC/tv55-back.png?thumb=1&w=960&f=webp&q=85"
        ],
        "part": ""
      },
      {
        "key": "65",
        "memory": "65″",
        "color": "",
        "hex": "",
        "photos": [
          "https://i02.appmifile.com/317_operatorx_operatorx_opx/26/04/2024/5f19cad717dd6484683473168e093a85.png?thumb=1&w=960&f=webp&q=85",
          "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-tv-a-pro-65-2025/PC/tv65-back.png?thumb=1&w=960&f=webp&q=85"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "xiaomi-tv-s-mini-led-2026",
    "name": "Xiaomi TV S Mini LED 2026",
    "brand": "Xiaomi",
    "category": "tv",
    "short_description": "4K-телевизор с QD-Mini LED, пиковой яркостью до 1200 нит и стереодинамиками.",
    "characteristics": "Экран: 65″ QD-Mini LED, 3840 × 2160\nЧастота обновления: 60 Гц\nПиковая яркость: до 1200 нит\nHDR: HDR10+, HLG, Filmmaker Mode\nЗвук: 2 × 15 Вт\nSmart TV: Google TV\nВстроенная память: 32 ГБ",
    "photos": [
      "https://i02.appmifile.com/697_operatorx_operatorx_xm/13/02/2026/3ae9c41efb860f01e767a5cb718040e0.png?thumb=1&w=960&f=webp&q=85",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-tv-s-mini-led-75-2026/pc/65-1.jpg?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "65",
        "memory": "65″",
        "color": "",
        "hex": "",
        "photos": [
          "https://i02.appmifile.com/697_operatorx_operatorx_xm/13/02/2026/3ae9c41efb860f01e767a5cb718040e0.png?thumb=1&w=960&f=webp&q=85",
          "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-tv-s-mini-led-75-2026/pc/65-1.jpg?thumb=1&w=960&f=webp&q=85"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "xiaomi-sound-outdoor",
    "name": "Xiaomi Sound Outdoor",
    "brand": "Xiaomi",
    "category": "tv",
    "short_description": "Портативная Bluetooth-колонка мощностью 30 Вт с защитой IP67.",
    "characteristics": "Формат: портативная Bluetooth-колонка\nМощность: 30 Вт\nПодключение: Bluetooth 5.4\nАвтономность: около 12 часов при 50% громкости\nЗащита: IP67\nЗарядка: USB-C",
    "photos": [
      "https://i02.appmifile.com/281_item_kz/12/03/2025/8695f44a4a50fd90d7c4673330299db1.png?thumb=1&w=960&f=webp&q=85",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-sound-outdoor/PC/4e9a2f8c1d6b0a5f3e7c2098b12d45e1.jpeg?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "black",
        "memory": "",
        "color": "Чёрный",
        "hex": "#26292c",
        "photos": [
          "https://i02.appmifile.com/281_item_kz/12/03/2025/8695f44a4a50fd90d7c4673330299db1.png?thumb=1&w=960&f=webp&q=85"
        ],
        "part": ""
      },
      {
        "key": "blue",
        "memory": "",
        "color": "Синий",
        "hex": "#34486a",
        "photos": [
          "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-sound-outdoor/PC/ef87e5630388cc25af0dc442d64f5b3c.jpg?thumb=1&w=960&f=webp&q=85"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "xiaomi-sound-pocket",
    "name": "Xiaomi Sound Pocket",
    "brand": "Xiaomi",
    "category": "tv",
    "short_description": "Компактная 5-ваттная колонка с USB-C и петелькой для переноски.",
    "characteristics": "Формат: портативная Bluetooth-колонка\nМощность: 5 Вт\nПодключение: Bluetooth 5.4\nАвтономность: около 10 часов при 40% громкости\nЗащита: IP67\nЗарядка: USB-C",
    "photos": [
      "https://i02.appmifile.com/799_item_kz/13/03/2025/b16fca5a1eb4189fd150d7926546fe22.png?thumb=1&w=960&f=webp&q=85",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-sound-pocket/PC/xiaomiyxnb_pcc.jpg?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "black",
        "memory": "",
        "color": "Чёрный",
        "hex": "#272a2e",
        "photos": [
          "https://i02.appmifile.com/799_item_kz/13/03/2025/b16fca5a1eb4189fd150d7926546fe22.png?thumb=1&w=960&f=webp&q=85"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "yandex-station-3",
    "name": "Яндекс Станция 3",
    "brand": "Яндекс",
    "category": "home",
    "short_description": "Умная колонка с Алисой, объёмным звуком 50 Вт и интерьерной подсветкой.",
    "characteristics": "Формат: умная колонка\nГолосовой помощник: Алиса\nМощность: 50 Вт\nУмный дом: Zigbee\nСвязь: Wi‑Fi, Bluetooth\nПодсветка: RGB, 16 млн цветов\nПитание: от сети",
    "photos": [
      "https://avatars.mds.yandex.net/get-yastore/18919159/5g82rpnl69cg27wjmlt6jczltwblsf49/x1080",
      "https://avatars.mds.yandex.net/get-yastore/19396857/lpmh2lbthkm96mn5bcwt9t77t4jvmf8b/x1080",
      "https://avatars.mds.yandex.net/get-yastore/21497181/sh9k85wwxgj856qn75dn8dls9wz2d5rq/x1080"
    ],
    "variants": [
      {
        "key": "gray",
        "memory": "",
        "color": "Серый",
        "hex": "#c0beb9",
        "photos": [
          "https://avatars.mds.yandex.net/get-yastore/18919159/5g82rpnl69cg27wjmlt6jczltwblsf49/x1080",
          "https://avatars.mds.yandex.net/get-yastore/19396857/lpmh2lbthkm96mn5bcwt9t77t4jvmf8b/x1080",
          "https://avatars.mds.yandex.net/get-yastore/21497181/sh9k85wwxgj856qn75dn8dls9wz2d5rq/x1080"
        ],
        "part": ""
      },
      {
        "key": "black",
        "memory": "",
        "color": "Чёрный",
        "hex": "#292b2e",
        "photos": [
          "https://cdn-viewer.diplodoc.com/docs-assets/alice/rev/r22440128/ru/station/_assets/station3/isometrics/black.png"
        ],
        "part": ""
      },
      {
        "key": "violet",
        "memory": "",
        "color": "Фиолетовый",
        "hex": "#7c72a4",
        "photos": [
          "https://cdn-viewer.diplodoc.com/docs-assets/alice/rev/r22440128/ru/station/_assets/station3/isometrics/violet.png"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "yandex-station-midi",
    "name": "Яндекс Станция Миди",
    "brand": "Яндекс",
    "category": "home",
    "short_description": "Умная колонка мощностью 24 Вт с Алисой и управлением совместимыми Zigbee-устройствами.",
    "characteristics": "Формат: умная колонка\nГолосовой помощник: Алиса\nМощность: 24 Вт\nДинамики: 3\nУмный дом: Zigbee\nСвязь: Wi‑Fi, Bluetooth\nПитание: от сети",
    "photos": [
      "https://avatars.mds.yandex.net/get-yastore/20493671/jc82ldzjz9rclxcldvblhbdjmt58rmv7/x1080",
      "https://avatars.mds.yandex.net/get-yastore/21136051/xd2tbzgt5jv8srn96l6bx4ww7jnt5zd9/x1080",
      "https://avatars.mds.yandex.net/get-yastore/20811730/gnxq48lpjjjcdvhh67c9hlkzwhkwkbh4/orig"
    ],
    "variants": [
      {
        "key": "green",
        "memory": "",
        "color": "Изумрудный",
        "hex": "#097e79",
        "photos": [
          "https://avatars.mds.yandex.net/get-yastore/20493671/jc82ldzjz9rclxcldvblhbdjmt58rmv7/x1080",
          "https://avatars.mds.yandex.net/get-yastore/21136051/xd2tbzgt5jv8srn96l6bx4ww7jnt5zd9/x1080",
          "https://avatars.mds.yandex.net/get-yastore/20811730/gnxq48lpjjjcdvhh67c9hlkzwhkwkbh4/orig"
        ],
        "part": ""
      },
      {
        "key": "black",
        "memory": "",
        "color": "Чёрный",
        "hex": "#2c2d30",
        "photos": [
          "https://cdn-viewer.diplodoc.com/docs-assets/alice/rev/r22440128/ru/station/_assets/station-midi/renders/midi-black.png"
        ],
        "part": ""
      },
      {
        "key": "gray",
        "memory": "",
        "color": "Серый",
        "hex": "#a7a5a4",
        "photos": [
          "https://cdn-viewer.diplodoc.com/docs-assets/alice/rev/r22440128/ru/station/_assets/station-midi/renders/midi-gray.png"
        ],
        "part": ""
      },
      {
        "key": "orange",
        "memory": "",
        "color": "Оранжевый",
        "hex": "#e96d3c",
        "photos": [
          "https://cdn-viewer.diplodoc.com/docs-assets/alice/rev/r22440128/ru/station/_assets/station-midi/renders/midi-orange.png"
        ],
        "part": ""
      },
      {
        "key": "raspberry",
        "memory": "",
        "color": "Малиновый",
        "hex": "#bc4d6e",
        "photos": [
          "https://cdn-viewer.diplodoc.com/docs-assets/alice/rev/r22440128/ru/station/_assets/station-midi/renders/midi-raspberry.png"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "apple-homepod-mini-2",
    "name": "Apple HomePod mini 2",
    "brand": "Apple",
    "category": "home",
    "short_description": "Компактная колонка с круговым звуком и AirPlay для устройств Apple.",
    "characteristics": "Формат: умная колонка\nЗвук: 360°, стереопара с совместимым HomePod\nПодключение: Wi‑Fi 6E, AirPlay\nУмный дом: Thread\nРазмеры: 84,3 × 97,9 мм\nПитание: от сети",
    "photos": [
      "https://www.apple.com/v/homepod-mini/o/images/specs/hero_homepod_mini_white__4s2xf4o4fmqi_large.jpg"
    ],
    "variants": [
      {
        "key": "white",
        "memory": "",
        "color": "White",
        "hex": "#e9e9e8",
        "photos": [
          "https://www.apple.com/v/homepod-mini/o/images/specs/hero_homepod_mini_white__4s2xf4o4fmqi_large.jpg"
        ],
        "part": ""
      },
      {
        "key": "pink",
        "memory": "",
        "color": "Pink",
        "hex": "#e9ced7",
        "photos": [
          "https://www.apple.com/v/homepod-mini/o/images/specs/hero_homepod_mini_pink__ftymxobqltym_large.jpg"
        ],
        "part": ""
      },
      {
        "key": "green",
        "memory": "",
        "color": "Green",
        "hex": "#33483c",
        "photos": [
          "https://www.apple.com/v/homepod-mini/o/images/specs/hero_homepod_mini_green__f098ta9ri6aa_large.jpg"
        ],
        "part": ""
      },
      {
        "key": "blue",
        "memory": "",
        "color": "Blue",
        "hex": "#415673",
        "photos": [
          "https://www.apple.com/v/homepod-mini/o/images/specs/hero_homepod_mini_blue__c62ucklh7nqu_large.jpg"
        ],
        "part": ""
      },
      {
        "key": "midnight",
        "memory": "",
        "color": "Midnight",
        "hex": "#282b31",
        "photos": [
          "https://www.apple.com/v/homepod-mini/o/images/specs/hero_homepod_mini_midnight__b56b6717llxy_large.jpg"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "xiaomi-gaming-monitor-g27i",
    "name": "Xiaomi Gaming Monitor G27i",
    "brand": "Xiaomi",
    "category": "monitors",
    "short_description": "27-дюймовый монитор Fast IPS для игр с частотой до 165 Гц.",
    "characteristics": "Экран: 27″ Fast IPS, 1920 × 1080\nЧастота обновления: до 165 Гц\nВремя отклика: 1 мс GtG\nЯркость: 250 кд/м² (типичная)\nВходы: DisplayPort, HDMI 2.0\nКрепление: VESA 75 × 75 мм\nКод модели: P27FBB-RGGL",
    "photos": [
      "https://i02.appmifile.com/996_operatorx_operatorx_opx/11/10/2023/9dea8e756a357911d5a9921a4f7af6af.png?thumb=1&w=960&f=webp&q=85",
      "https://i02.appmifile.com/mi-com-product/fly-birds/PC/bc6e0c17a4b9a2ae501567718d391042.jpg?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "27",
        "memory": "27″",
        "color": "",
        "hex": "",
        "photos": [],
        "part": "P27FBB-RGGL"
      }
    ]
  },
  {
    "slug": "xiaomi-curved-gaming-monitor-g34wqi",
    "name": "Xiaomi Curved Gaming Monitor G34WQi",
    "brand": "Xiaomi",
    "category": "monitors",
    "short_description": "Изогнутый монитор 21:9 с разрешением UWQHD и частотой до 180 Гц.",
    "characteristics": "Экран: 34″, 3440 × 1440, 21:9\nКривизна: 1500R\nЧастота обновления: до 180 Гц\nВремя отклика: 1 мс MPRT\nВходы: 2 × DisplayPort, 2 × HDMI\nКрепление: VESA 75 × 75 мм",
    "photos": [
      "https://i02.appmifile.com/934_operatorx_operatorx_opx/18/03/2024/cbe8dbfed741a24ab45c710e2c6d2513.png?thumb=1&w=960&f=webp&q=85",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-curved-gaming-monitor-g34wqi/PC/cf59f8745bc9083a81790ba34956b230.jpg?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "34",
        "memory": "34″",
        "color": "",
        "hex": "",
        "photos": [],
        "part": ""
      }
    ]
  },
  {
    "slug": "sony-playstation-5-slim",
    "name": "Sony PlayStation 5 Slim",
    "brand": "Sony",
    "category": "gaming",
    "short_description": "Компактная PlayStation 5 с дисководом Ultra HD Blu-ray и SSD на 1 ТБ.",
    "characteristics": "Накопитель: SSD 1 ТБ\nДисковод: Ultra HD Blu-ray\nВидеовыход: 4K, до 120 кадров/с в совместимых играх\nРасширение: слот M.2 SSD\nВ комплекте: контроллер DualSense\nПодставка для вертикальной установки: приобретается отдельно",
    "photos": [
      "https://media.direct.playstation.com/is/image/sierialto/2025-PS5-Disc-Hero1?wid=900&fmt=jpg",
      "https://media.direct.playstation.com/is/image/sierialto/2025-PS5-Disc-Hero-2-forward-facing?wid=900&fmt=jpg"
    ],
    "variants": [
      {
        "key": "disc-1tb",
        "memory": "1 ТБ",
        "color": "",
        "hex": "",
        "photos": [],
        "part": "Disc"
      }
    ]
  },
  {
    "slug": "sony-dualsense",
    "name": "Sony DualSense",
    "brand": "Sony",
    "category": "gaming",
    "short_description": "Контроллер для PS5 с адаптивными триггерами и тактильной отдачей.",
    "characteristics": "Назначение: беспроводной игровой контроллер\nСовместимость: PS5, поддерживаемые ПК, Mac и мобильные устройства\nПодключение: Bluetooth, USB-C\nУправление: адаптивные триггеры, тактильная отдача\nАудио: микрофон, разъём 3,5 мм\nПитание: встроенный аккумулятор",
    "photos": [
      "https://media.direct.playstation.com/is/image/sierialto/dualsense-hero-1?wid=900&fmt=jpg",
      "https://media.direct.playstation.com/is/image/sierialto/dualsense-hero-2?wid=900&fmt=jpg",
      "https://media.direct.playstation.com/is/image/sierialto/dualsense-hero-3?wid=900&fmt=jpg"
    ],
    "variants": [
      {
        "key": "white",
        "memory": "",
        "color": "Белый",
        "hex": "#efefee",
        "photos": [
          "https://media.direct.playstation.com/is/image/sierialto/dualsense-hero-1?wid=900&fmt=jpg",
          "https://media.direct.playstation.com/is/image/sierialto/dualsense-hero-2?wid=900&fmt=jpg",
          "https://media.direct.playstation.com/is/image/sierialto/dualsense-hero-3?wid=900&fmt=jpg"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "xiaomi-compact-hair-dryer-h101",
    "name": "Xiaomi Compact Hair Dryer H101",
    "brand": "Xiaomi",
    "category": "beauty",
    "short_description": "Складной фен с насадкой-концентратором для дома и поездок.",
    "characteristics": "Тип: складной фен\nМощность: 1600 Вт\nУправление: два уровня скорости и температуры\nНапряжение: 220–240 В\nВ комплекте: насадка-концентратор",
    "photos": [
      "https://i02.appmifile.com/356_item_kz/18/03/2025/128e79c3312b4f06b77b6f1bebfb7dfa.png?thumb=1&w=960&f=webp&q=85",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-compact-hair-dryer-h101/pc/01-backgroundImage.jpg?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "white",
        "memory": "",
        "color": "Белый",
        "hex": "#f1efee",
        "photos": [
          "https://i02.appmifile.com/356_item_kz/18/03/2025/128e79c3312b4f06b77b6f1bebfb7dfa.png?thumb=1&w=960&f=webp&q=85"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "xiaomi-water-ionic-hair-dryer-h500",
    "name": "Xiaomi Water Ionic Hair Dryer H500",
    "brand": "Xiaomi",
    "category": "beauty",
    "short_description": "Фен с водной ионизацией и магнитной насадкой.",
    "characteristics": "Тип: фен с водной ионизацией\nМощность: 1800 Вт\nНапряжение: 220–240 В\nРежимы: горячий и холодный воздух, чередование температур\nВ комплекте: магнитная насадка-концентратор",
    "photos": [
      "https://i01.appmifile.com/webfile/globalimg/bulaiyu/900.png"
    ],
    "variants": [
      {
        "key": "silver",
        "memory": "",
        "color": "Серебристый",
        "hex": "#d7d6d3",
        "photos": [
          "https://i01.appmifile.com/webfile/globalimg/bulaiyu/900.png"
        ],
        "part": ""
      }
    ]
  },
  {
    "slug": "xiaomi-power-bank-33w-10000-pocket-edition-pro",
    "name": "Xiaomi 33W Power Bank 10000 Pocket Edition Pro",
    "brand": "Xiaomi",
    "category": "accessories",
    "short_description": "Компактный аккумулятор на 10 000 мА·ч с быстрой зарядкой через USB-C.",
    "characteristics": "Ёмкость аккумулятора: 10 000 мА·ч\nМаксимальная мощность USB-C: 33 Вт\nРазъёмы: USB-C, USB-A\nUSB-C: вход и выход\nРазмеры: 105 × 55,8 × 25,5 мм",
    "photos": [
      "https://cdn.ksyru0-fusion.fds.api.mi-img.com/b2c-mishop-pms-ru/pms_1670230223.87116288.png",
      "https://i02.appmifile.com/mi-com-product/fly-birds/pc/xiaomi-33w-power-bank-10000mah-pocket-edition-pro/9ad4931d265f3e54a7fa5653a61a50c0.jpg?thumb=1&w=960&f=webp&q=85"
    ],
    "variants": [
      {
        "key": "blue",
        "memory": "",
        "color": "Синий",
        "hex": "#3a466c",
        "photos": [
          "https://cdn.ksyru0-fusion.fds.api.mi-img.com/b2c-mishop-pms-ru/pms_1670230223.87116288.png"
        ],
        "part": ""
      }
    ]
  }
]
$catalog$::jsonb) AS product(
  slug text, name text, brand text, category text, short_description text,
  characteristics text, photos text[], variants jsonb
);

WITH inserted AS (
  INSERT INTO "Product" (
    "id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription",
    "characteristics", "image", "images", "colors", "status", "sortOrder", "updatedAt"
  )
  SELECT 'q-model-' || source.slug, source.slug, source.name, source.brand, category."id", category."slug",
    source.short_description, source.short_description, source.characteristics, source.photos[1], source.photos,
    ARRAY(SELECT variant->>'hex' FROM jsonb_array_elements(source.variants) AS item(variant) WHERE variant->>'hex' <> ''),
    'active'::"EntityStatus", 2400, CURRENT_TIMESTAMP
  FROM quantumm_catalog_additions AS source
  JOIN "Category" AS category ON category."slug" = source.category
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name"
)
INSERT INTO "ProductVariant" (
  "id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "images",
  "price", "stock", "status", "updatedAt"
)
SELECT 'q-var-' || inserted."slug" || '-' || item.key, inserted."id",
  'Q-' || upper(inserted."slug" || '-' || item.key), inserted."slug" || '-' || item.key,
  concat_ws(' · ', inserted."name", NULLIF(item.memory, ''), NULLIF(item.color, ''), NULLIF(item.part, '')),
  item.memory, item.color, item.hex, item.photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM inserted
JOIN quantumm_catalog_additions AS source ON source.slug = inserted."slug"
CROSS JOIN LATERAL jsonb_to_recordset(source.variants) AS item(key text, memory text, color text, hex text, photos text[], part text)
ON CONFLICT DO NOTHING;

-- Hide old Apple model entries only after the combined card contains public variants.
WITH aliases(old_slug, combined_slug) AS (
  VALUES
    ('ipad-mini-a17-pro', 'ipad-mini-a20-pro'),
    ('ipad-pro-13-m5', 'ipad-pro-11-m5'),
    ('ipad-pro-13-m4', 'ipad-pro-11-m5'),
    ('ipad-pro-11-m4', 'ipad-pro-11-m5'),
    ('ipad-air-13-m4', 'ipad-air-11-m4'),
    ('ipad-air-13-m3', 'ipad-air-11-m4'),
    ('ipad-air-11-m3', 'ipad-air-11-m4'),
    ('macbook-pro-16-m5-max-proled', 'macbook-pro-14-m5-pro-proled'),
    ('macbook-pro-14-m5-max-proled', 'macbook-pro-14-m5-pro-proled'),
    ('macbook-pro-16-m5-max', 'macbook-pro-14-m6'),
    ('macbook-pro-14-m5-max', 'macbook-pro-14-m6'),
    ('macbook-pro-14-m5-pro', 'macbook-pro-14-m6'),
    ('macbook-pro-14-m5', 'macbook-pro-14-m6'),
    ('macbook-air-15-m5', 'macbook-air-13-m5'),
    ('macbook-air-15-m4', 'macbook-air-13-m5'),
    ('macbook-air-13-m4', 'macbook-air-13-m5')
)
UPDATE "Product" AS old_product
SET "status" = 'hidden'::"EntityStatus", "updatedAt" = CURRENT_TIMESTAMP
FROM aliases
JOIN "Product" AS combined ON combined."slug" = aliases.combined_slug
WHERE old_product."slug" = aliases.old_slug
  AND old_product."status" = 'active'
  AND combined."status" = 'active'
  AND EXISTS (
    SELECT 1 FROM "ProductVariant" AS variant
    WHERE variant."productId" = combined."id" AND variant."status" IN ('active', 'out_of_stock')
  )
  AND NOT EXISTS (
    SELECT 1 FROM "ProductVariant" AS variant
    WHERE variant."productId" = old_product."id" AND variant."status" IN ('active', 'out_of_stock')
  );

-- Clear the test price only if the exact live test values are still present.
UPDATE "ProductVariant"
SET "price" = 0, "oldPrice" = NULL, "updatedAt" = CURRENT_TIMESTAMP
WHERE "sku" = 'Q-IPHONE-18-PRO-MAX-512-BURGUNDY-SIM-ESIM'
  AND "price" = 29 AND "oldPrice" = 49 AND "stock" = 5;

COMMIT;
