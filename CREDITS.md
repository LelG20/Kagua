# Credits

All photos are from [Wikimedia Commons](https://commons.wikimedia.org) under open licences. They were resized and re-saved as JPEG (removing their original metadata).
They are used as **sample data** only: they do not show Kenyan collection claims, and the collectors, weights and destinations attached to them in Kagua are invented.

| File | Title | Author | Licence | Source |
|---|---|---|---|---|
| `cans-sacks.jpg` | Bagged plastic bottles in Seme.jpg | Bibiire1 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:Bagged_plastic_bottles_in_Seme.jpg) |
| `pet-bag-2.jpg` | Empty recyclable beverage containers in plastic bag.jpg | Fourteenzerozero | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Empty_recyclable_beverage_containers_in_plastic_bag.jpg) |
| `pet-bodaboda.jpg` | Bodaboda transporting empty bottles.jpg | Elton Kann | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Bodaboda_transporting_empty_bottles.jpg) |
| `pet-bales.jpg` | Bales of PET bottles.jpg | Michal Maňas | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | [Commons](https://commons.wikimedia.org/wiki/File:Bales_of_PET_bottles.jpg) |
| `pet-sorting.jpg` | DFC 4507 A worker sorting recyclable plastic bottles into large collection sacks along a quiet urban street.jpg | PattayaPatrol | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:DFC_4507_A_worker_sorting_recyclable_plastic_bottles_into_large_collection_sacks_along_a_quiet_urban_street.jpg) |
| `hdpe-bales.jpg` | HDPE Jerry Can Bales.jpg | ScrapManagement | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:HDPE_Jerry_Can_Bales.jpg) |
| `carton-bales.jpg` | Laborers unloading bales of scrap cardboard from truck Khulna.jpg | TanvirSdq | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:Laborers_unloading_bales_of_scrap_cardboard_from_truck_Khulna.jpg) |
| `metal-scrap.jpg` | Seattle - metal piled up for recycling at Terminal 105.jpg | Joe Mabel | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](https://commons.wikimedia.org/wiki/File:Seattle_-_metal_piled_up_for_recycling_at_Terminal_105.jpg) |
| `not-waste-cat.jpg` | Tabby cat with blue eyes-3336579.jpg | AdinaVoicu | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Commons](https://commons.wikimedia.org/wiki/File:Tabby_cat_with_blue_eyes-3336579.jpg) |

**Note on `cans-sacks.jpg`:** The Commons title says plastic bottles, but the sacks visibly hold crushed drink cans (both Gemini models agree, and so does a look at the photo), so Kagua treats this photo as metal.

## Derivatives made for test cases

These modified copies are released under the same licence as their original.

| File | Made from | Change |
|---|---|---|
| `derived/reused-pet-sorting.jpg` | `pet-sorting.jpg` | Resized to 1200 px and re-saved at JPEG quality 70 (simulates a re-shared photo) |
| `derived/edited-hdpe-bales.jpg` | `hdpe-bales.jpg` | Brightened 15%; EXIF set to Software "Adobe Photoshop 25.0" and capture date 2026-11-09 |
| `derived/stale-pet-bales.jpg` | `pet-bales.jpg` | EXIF capture date set to 2026-11-15 (no other change) |

## Software

Built with Next.js, the Vercel AI SDK, Neon serverless Postgres, sharp and exifr (see `package.json` for versions and their licences).
