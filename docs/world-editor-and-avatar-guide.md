# World Editor & Avatar Studio Guide

## World Editor Overview

Open the **Editor de Mundos** from the Title Screen or at any time during Play Mode using the **Editar** button in the top-right HUD. Click **Probar Mundo** at the top-right of the editor to immediately jump in and test your level with your avatar.

### Editor Tools

- **Colocar (Place)**: Left-click on the grid or on any face of an existing block to snap a new block in place. Press `R` (or click the angle button) to rotate blocks in 90° steps.
- **Pintar (Paint)**: Left-click any existing block to recolor it with the currently selected brick color.
- **Borrar (Erase)**: Left-click any block to remove it—or **Right-click** any block at any time for instant deletion without switching tools.
- **Deshacer / Rehacer**: `Ctrl+Z` / `Ctrl+Y` (up to 40 steps).
- **Cielo (Sky Presets)**: Switch lighting and atmosphere between **Día**, **Atardecer**, and **Noche** from the top bar.

### Block Catalog

#### Building Blocks (*Construcción*)

| Block | Behavior / Material | Scalable Sizes |
| --- | --- | --- |
| **Bloque Stud** | Classic glossy brick with bump-mapped circular studs | `2×1×2`, `4×1×4`, `2×2×2`, `4×1×2`, `1×3×1` |
| **Césped** | Matte grass top over textured earth sides | Scalable |
| **Madera** | Wood planks with grain bump map | Scalable |
| **Ladrillo** | Staggered masonry bricks with mortar relief | Scalable |
| **Metal** | Brushed diamond-plate steel with high metallic sheen | Scalable |
| **Cristal** | Translucent clearcoat glass blocks | Scalable |
| **Árbol Blox** | Composite decorative multi-tier blocky tree | Fixed (`2×4×2`) |

#### Gameplay & Obby Blocks (*Juego y Obby*)

| Block | Mechanic |
| --- | --- |
| **Inicio (Spawn)** | Sets the starting position for the world (one active spawn per world) |
| **Checkpoint** | Saves respawn position on touch; flag turns emerald green with particles |
| **Moneda** | Spinning collectible coin tracked in the HUD counter |
| **Trampolín** | High-velocity vertical spring launch and double-jump reset |
| **Acelerador** | Grants temporary turbo sprint speed and widened camera FOV |
| **Hielo** | Low-friction slippery platform |
| **Móvil** | Oscillating horizontal/vertical moving platform that carries the player |
| **Lava** | Emissive hazard that respawns the player at the latest checkpoint |
| **Meta Trofeo** | Checkered victory stage with spinning golden trophy that completes the run |

### Saving & Managing Worlds

- Edit the world title in the top-left input and click **Guardar Mundo** to persist changes in browser `localStorage`.
- Editing and saving an official built-in world automatically creates a personal editable copy so the original template stays intact.
- Open the **Mis Mundos** tab in the bottom dock to create a blank island (**Crear Isla Vacía**), switch worlds, or delete custom worlds.

---

## Avatar Studio Overview

Open **Personalizar Avatar** from the Title Screen, Play HUD, or Pause menu. Drag directly over the 3D character to spin your avatar 360° on its studio pedestal. Every change saves automatically.

### Customization Tabs

1. **Preajustes (Presets)**: Six one-click themes (*Clásico Blox*, *Rey Dorado*, *Astronauta*, *Ninja Sombra*, *Ciber Piloto*, *Mago Estelar*) plus an **Aleatorio** randomizer button.
2. **Colores (Body Colors)**: Independent color swatches for **Piel**, **Torso**, **Brazo Izq.**, **Brazo Der.**, **Piernas**, **Sombrero**, and **Accesorio**.
3. **Rostro y Sombrero (Face & Headgear)**:
   - Faces: *Clásica*, *Genial*, *Guiño*, *Alegre*, *Ciber*, *Ninja*.
   - Hats: *Ninguno*, *Gorra*, *Corona*, *Casco Espacial*, *Mago*, *Cresta Punk*, *Orejas Gato*.
4. **Accesorios (Back Gear & Eyewear)**:
   - Back: *Ninguno*, *Mochila*, *Capa*, *Jetpack*, *Alas Cristal*.
   - Glasses: *Sin gafas*, *Gafas de Sol*, *Visor Neón*.
5. **Tamaño (Scale)**: Adjust avatar scale smoothly between `85%` and `115%`.
