# README Cover Design Spec

## Context

The project is a VS Code extension named `Codebase Explorer`. Its README currently explains the product clearly, but the top of the document relies on two ordinary screenshots (`media/overview.png` and `media/flow.png`). The next visual asset should work as a single README cover image that communicates the product category before the user starts reading.

The cover should fit the recent positioning of the extension:

- codebase onboarding
- markdown-first architecture reading
- guided runtime flow exploration
- source-to-explanation navigation inside an editor workflow

The image is intended as a raster README asset, not a literal product screenshot and not a logo.

## Goal

Create a horizontal hero-style cover image for the README that communicates:

- this is a developer tool
- it helps turn raw code into understandable flows and structure
- the experience combines code, guided paths, and readable explanations

The image should stand on its own without any title text embedded in the artwork.

## Output

- One horizontal cover image for README usage
- No title text
- No logo lockup requirement
- Dark technical visual direction
- Suitable for placement near the top of `README.md`

## Chosen Direction

The selected direction is a hybrid of:

- a central flow-diagram composition
- editor-like product language

This means the image should behave like a product hero rather than a pure illustration, while still using abstracted flow and code elements instead of a literal UI screenshot.

## Visual Concept

The image should read as a dark technical poster centered on a guided exploration path.

The main composition uses a left-to-right or slightly diagonal sequence of glowing nodes connected by flow lines. Around that sequence, the image includes layered fragments of code cards, markdown-like reading panels, and module outlines. The visual story should suggest that a messy codebase is being transformed into a navigable understanding path.

The composition must not feel like a generic network graph. It needs a clear reading hierarchy:

1. the exploration path is primary
2. code and document fragments are secondary support
3. decorative atmosphere is tertiary only

## Composition Requirements

- Landscape orientation, optimized for README header usage
- Central or near-central flow path with 4 to 6 nodes
- Nodes should feel curated and intentional, not random graph clutter
- Include at least:
  - code snippets or code cards
  - arrows, connectors, or directional flow cues
  - markdown/document reading surfaces
- Use editor-adjacent framing language such as panels, cards, side rails, or code-window fragments
- Do not use a full realistic VS Code screenshot
- Do not place a large title, slogan, or paragraph in the image

## Style Requirements

- Dark technical mood
- Palette based on navy, graphite, slate, and cool accent glows
- Avoid pure black backgrounds with no depth
- Avoid loud marketing gradients or consumer-app aesthetics
- Keep the image polished and structured rather than playful or sketchy
- Hand-drawn energy may appear in arrows, markups, or annotations, but the overall image should still look deliberate and product-grade

## Content Signals To Preserve

Because the image contains no title text, it must communicate purpose through visual signals. The final image should preserve at least these three categories:

- code
- flow
- documentation/reading

Editor context is also desirable, but it is supportive rather than mandatory if the first three signals are strong.

## Explicit Exclusions

The image should avoid:

- embedded title text such as `Codebase Explorer`
- a literal screenshot collage
- an overly hand-sketched whiteboard look
- a generic dependency graph with hundreds of meaningless nodes
- cartoon mascots or character illustration
- bright purple default AI-art styling
- heavy branding that overwhelms the product concept

## Recommended Prompt Shape

Use case: stylized-concept
Asset type: README hero cover
Primary request: a dark horizontal technical poster for a developer tool that turns source code into readable architecture and guided execution flows
Scene/backdrop: deep navy and graphite layered background with subtle atmospheric gradients and faint panel structure
Subject: a central glowing exploration path with connected nodes, surrounded by code cards, markdown reading panels, and abstract editor UI fragments
Style/medium: polished concept illustration with product-hero composition, not a literal screenshot
Composition/framing: wide landscape banner, strong center hierarchy, left-to-right reading flow, negative space preserved for README breathing room
Lighting/mood: cool luminous highlights, focused, intelligent, exploratory
Color palette: slate, graphite, deep blue, cyan accents, restrained teal glow
Materials/textures: glassy UI cards, soft bloom lines, subtle diagram texture
Constraints: no title text, no logo, no watermark, no cartoon characters, no cluttered graph noise
Avoid: bright purple palette, messy whiteboard doodles, photoreal humans, fake startup ad style

## Success Criteria

The cover is successful if a developer can infer, before reading any text, that the product helps explore and understand a codebase through guided structure rather than raw file browsing.

It should feel more like an engineering tool concept poster than a marketing banner, while still being visually strong enough to anchor the top of the README.
