<p align="center">
  <img src="https://mawaysu.web.app/logo.png" width="200" alt="Mawaysu Logo">
</p>

# Mawaysu

## About the Project

**To know you, Be you.**

Mawaysu explores the intersection of Architectural Psychology and Digital Space, including how digital layouts, interfaces, and virtual environments can influence cognition, emotion, and behaviour. The project creates a digital experience for self-discovery and personal growth.

The application includes a persistent Firebase sign-in, a first-login self-discovery assessment, and separate Home, Discover, Learn, Connections, Journal, Create, Spaces, My Growth, My Archive, and Profile destinations. Home shows an optional daily activity streak: saving content or publishing user-created writing counts once per local calendar day, without reminders or missed-day penalties. My Growth includes optional private mood check-ins, flexible habit notes without streaks or missed-day penalties, and a rolling seven-day intention planner. Learn includes a private reading shelf with user-entered book details and notes.

Colour Analysis retains the original five-core/five-supporting palettes and contrast checker. Additions include calculated Colour DNA and hue relationships, an interactive Colour Galaxy, twenty archetype-specific Colour Stories, material/finish/light previews, calculated time-of-day variations, an HSL palette composer with gradient export, compatibility exploration across saved palettes and room concepts, Colour Museum exhibits, and locally generated artwork with seven selectable silhouettes and editable background-gradient colours and direction. Artwork, palette experiments, colour exhibits, and combinations can be saved to My Archive; saved artwork can also be selected or cleared as a private Profile background.

Room Analysis retains Walls, Flooring, Furniture, and Lighting and the existing sensory profiles. It adds architectural identities and signature objects for all twenty archetypes, five contextual design lenses for each existing room-element recommendation, an optional private Sensory Space Map, Spatial Harmony's eleven colour/material comparisons and eight transparent review dimensions, and a customizable Signature Space. The design-blend explorer lets users explicitly curate three archetype influences; it does not invent quiz weights. The existing quiz stores one overall-result archetype, so an assessment-derived weighted hybrid is not available until the assessment itself records meaningful per-archetype scores.

Archive cards expand to show saved descriptions, palette values, dates, and structured design details; items can be deleted from their existing private collections. These features reuse the existing Firebase user and My Archive data model and add no paid service or dependency; Firestore usage remains subject to the project's plan, quotas, and billing settings. Colour calculations and visual comparisons are creative design aids, not psychological predictions or validated measures of room quality. Learning modules are source-linked and distinguish educational interpretation from clinical or scientific certainty. The first 20 Psychology and Human Behaviour lessons have been written and referenced; only completed, sourced modules are presented.

Key areas of exploration include:
* Spatial cognition: How users navigate, map, and perceive boundaries within a digital environment.
* Environmental affect: The emotional impact of digital layouts, scale, and visual hierarchy.

## Creator

Charitha Sai Akshara Pokuri

## Usage

Mawaysu is hosted at [mawaysu.web.app](https://mawaysu.web.app/), its only configured public site. The public root page is crawlable without JavaScript, and `/login` opens the existing sign-in or account-creation flow while authenticated visitors continue to their dashboard. The GitHub Actions workflow deploys the static site in `public/` to Firebase Hosting after a push to `main`, using the existing Firebase project and data.

The interface uses the supplied Mawaysu logo and a dark-plum celestial theme by default. Profile settings can switch to light or system themes and enable larger text, higher contrast, or reduced motion.

The SEO generation script uses `SITE_URL` when set and otherwise defaults to the production URL. It generates `public/robots.txt` and `public/sitemap.xml`.

The assessment, quiz, archetype result, colour analysis, and room analysis are rendered as routes within the main application shell. Former assessment-page URLs are normalized to their matching in-app routes, and requests for `/legacy.html` redirect into the application. The archetype result includes a share-card preview with image download and native sharing where supported; colour swatches reveal accessible design notes and copyable HEX values, while room analysis adapts its wall, flooring, furniture, lighting, and four-part sensory profile to each of the 20 archetypes. Room guidance is offered as flexible design inspiration, not a prediction or clinical claim. Firebase Auth uses browser-local persistence; a user's first authenticated visit opens the assessment until a result is saved. Firestore rules are maintained in `firestore.rules`. Profile avatars use built-in symbols, not uploaded files; Cloud Storage is not initialized or used in the no-cost configuration.

The Home page includes a public-notes feed where signed-in members can publish notes or polls, react, save notes to their private archive, and comment. Poll selections are stored without profile identifiers. These community posts are public to signed-in members and are separate from the private Journal.

Connections show bounded username-only suggestions after two characters, including prefix, contained, and close-spelling matches; selecting a result opens its public profile before an explicit request can be sent. Public profiles expose only a username, display name, and optional short bio. Connection sharing is limited to the curated daily affirmation; there is no chat, private-message, or custom-message feature. A user may also publish that daily affirmation to the signed-in Mawaysu community. The corresponding Firestore rules must be deployed before notes, polls, or social features are available in production.

Connections also includes Family Trees: users with a public username can create independent trees, invite people with unique codes, or request to join approval-required trees. Members can assign playful roles and generations, add registered usernames, manage their chosen-family structure, and download a full-resolution PNG. Tree creators can quickly arrange two members with a relationship equation (Mother, Father, Daughter, Son, Brother, or Sister). Tree membership and invitation actions are validated by Firestore rules. Profile cards use the account's existing public username, display name, and built-in avatar symbol; family roles are fictional/social labels, not genealogy. Family tree details are included in the existing account data export.

Profile includes the account editor and built-in avatar choices, My Notes / Featured / Saved writing tabs, assessment tools, archetype, colour and room summaries, a daily affirmation, and account controls. Display name, bio, and selected built-in avatar are saved together. Usernames can be changed up to twice in any rolling 30-day period, enforced by Firestore rules. Saved community notes remain private to the signed-in user; Featured selections are also private. Full assessment and colour/room analyses open from the corresponding Profile links. Deactivation and deletion requests are recorded privately for administrator processing; they do not immediately deactivate or delete the account. Profile remains a full application destination, with navigation available on mobile and the Mawaysu home link on desktop.

## License

This project is proprietary. See the [LICENSE](LICENSE) file for details.
