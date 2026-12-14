import { decodeJxl, identifyImage } from './jxl.js';
import { inspectArtwork } from './image-analysis.js';
import { setupStudio } from './studio.js';

const PRESETS = [
  {id:"poster",width:680,height:1000,shape:"poster",mode:"cover",icon:"▯",faq:"8"},
  {id:"season-poster",width:680,height:1000,shape:"poster season",mode:"cover",icon:"▯",faq:"8"},
  {id:"background",width:1920,height:1080,shape:"wide",mode:"cover",icon:"▱",faq:"10"},
  {id:"clearlogo",width:800,height:310,shape:"logo",mode:"contain",icon:"━",faq:"96",gutter:10,pngOnly:true},
  {id:"banner",width:758,height:140,shape:"wide",mode:"cover",icon:"▱",faq:"11"},
  {id:"icon",width:1024,height:1024,shape:"square",mode:"cover",icon:"□",faq:"12"},
  {id:"clearart",width:1000,height:562,shape:"wide",mode:"contain",icon:"▱",faq:"95",pngOnly:true},
  {id:"episode-hd",width:640,height:360,shape:"wide",mode:"cover",icon:"▱",faq:"6"},
  {id:"episode-sd",width:640,height:480,shape:"poster",mode:"cover",icon:"▯",faq:"6"}
].map(preset => ({...preset,preserveResolution:true}));

const COPY = {
 en:{
  privacyPill:"Files stay on your device",tvdbRules:"TheTVDB guidelines ↗",languageLabel:"Language",stepImage:"01 / IMAGE",fileStateEmpty:"No file yet",fileStateLoaded:"Image loaded",addImage:"Add an image",dropOrBrowse:"Drop it here or browse",removeImage:"Remove image",stepPreset:"02 / TVDB PRESET",chooseImageType:"Choose an image type",morePresets:"+ More TheTVDB formats",fewerPresets:"− Fewer formats",customSize:"Custom size",customRatio:"custom ratio",width:"Width",height:"Height",applySize:"Apply size",qualityTitle:"Keep the original quality",qualityCopy:"PNG encoding is lossless. JPEG is lossy. Cropping or resizing changes pixels, and small sources are never silently enlarged.",
  pageTitle:"Artwork, precisely framed",pageIntro:"Choose a preset, position the crop and export.",localBadge:"⌘ &nbsp;Processed locally",centerImage:"Center image",centered:"Centered",moved:"Moved",canvasReady:"Your canvas is ready",canvasHint:"Add an image on the left<br>to adjust its crop.",dragToMove:"Drag to reposition",stageCaption:"Drag to reposition · use Center image for exact alignment",position:"POSITION",nudgeHint:"Move in small steps",zoom:"ZOOM",choosePresetGuideline:"Choose a preset to see its guidelines",guidelineIntro:"TheTVDB dimensions and artwork reminders appear here.",viewRules:"View rules ↗",generalRules:"General guidelines ↗",customPreset:"Custom size",customGuideline:"Custom dimensions are not an official TheTVDB preset. Check the linked artwork rules before uploading.",customTitle:"Custom dimensions set",stepOutput:"03 / OUTPUT",canvasSize:"CANVAS SIZE",exactPixels:"pixels · exact",checksTitle:"Checks",sourceResolution:"Source resolution",alignment:"Alignment",fileSize:"Source file size",addImageCheck:"Add an image",centeredOnCanvas:"Centered on the canvas",tvdbLimit:"TheTVDB upload limit: 10 MB",tooSmallCover:"Too small for this crop · choose a larger source",tooSmallContain:"Source dimensions are below the TheTVDB minimum",sourceDimensions:"{width} × {height} px · no upscaling",exactlyCentered:"Exactly centered",imageMoved:"Image is repositioned",under10:"{size} · under 10 MB",checkExportSize:"{size} · check the exported file size",
  seasonLabel:"Season label",addSeasonLabel:"Add season label",seasonGuidance:"A label alone does not make artwork season-specific. Use relevant season imagery or a series logo; season 1 is an exception.",autoStyle:"Find a clear spot & match contrast",seasonNumber:"Season number",seasonPrefix:"Season",labelPosition:"Label position",textColor:"Text color",badgeColor:"Badge color",typeStyle:"Type style",position_bottom_left:"Bottom left",position_bottom_center:"Bottom center",position_bottom_right:"Bottom right",position_top_left:"Top left",position_top_center:"Top center",position_top_right:"Top right",autoStatus:"Placed at {position}; colors sampled from that area.",autoNeedsImage:"Add an image first to find a clear spot.",autoFailed:"Could not inspect this image. Choose a position manually.",
  exportTitle:"Export",fileFormat:"File format",pngOption:"PNG · lossless",jpegOption:"JPEG · smaller file",formatPng:"PNG preserves transparency and adds no encoding loss. Cropping and resizing can still change pixels.",formatJpeg:"JPEG is lossy and does not support transparency. PNG encoding is lossless.",formatPngRequired:"TheTVDB requires transparent PNG artwork for this preset. JPEG is disabled.",jpegQuality:"JPEG quality",transparentBackground:"Background for transparency",download:"↓ &nbsp;Download {format}",addImageToExport:"Add an image to export.",upscaleBlocked:"The source would need upscaling. TheTVDB advises against this; choose a larger image.",underfilledSource:"A larger source is needed to meet the TheTVDB minimum dimensions.",readyToExport:"Ready to export as {format}.",sourceFileBig:"Source file is over 10 MB. Check the exported file size before uploading.",chooseImageError:"Choose a PNG, JPG, WebP or AVIF image.",openImageError:"This image could not be opened.",customSizeError:"Choose a width and height between 1 and 12,000 pixels.",customTooLarge:"This canvas exceeds 40 megapixels. Choose smaller dimensions.",preparing:"Preparing your file…",exportFailed:"Export failed. Try another image.",downloaded:"Downloaded · {size} · {width} × {height} px.",downloadedTooBig:"Downloaded · {size}. This exceeds TheTVDB's 10 MB upload limit.",privacyTitle:"Private by design",privacyCopy:"Images are processed in your browser and never uploaded.",footerCopy:"Made for TheTVDB artwork · TheTVDB decides what it accepts.",
  "preset_poster":"Poster","preset_season-poster":"Season poster","preset_background":"Background","preset_clearlogo":"ClearLogo","preset_banner":"Banner","preset_icon":"Icon","preset_clearart":"ClearArt","preset_episode-hd":"Episode · HD","preset_episode-sd":"Episode · SD",
  "guide_poster":"680 × 1000 px. Use a series-level poster that represents the whole series, not a specific season or episode. Do not stretch or upscale it.","guide_season-poster":"680 × 1000 px. Identify the season and use season-relevant imagery or a series logo. Season 1 is exempt from the season identifier requirement; cast shown must belong to that season.","guide_background":"1920 × 1080 px. Fill the frame with unique artwork. Do not add borders, masks, vignettes or a poster on a plain background. Avoid spoilers and watermarks.","guide_clearlogo":"800 × 310 px · transparent PNG only. Center the series or movie logo with a 10 px gutter; fill up to 780 × 290 px without stretching. It should remain visible on light and dark backgrounds.","guide_banner":"758 × 140 px. Keep all logo text legible and complete. For a blank banner, leave the left side clear for TheTVDB's generated text.","guide_icon":"1024 × 1024 px. Center the artwork and use most of the square without cropping logos or stretching a poster. Check visibility on light and dark backgrounds.","guide_clearart":"1000 × 562 px · transparent PNG only. Include recognizable characters or objects and the series logo. No solid background, extra text or cropped logo; keep transparency clean.","guide_episode-hd":"640 × 360 px for HD. Use a unique image that represents the episode. Avoid spoilers, title cards, subtitles and watermarks; keep the original aspect ratio.","guide_episode-sd":"640 × 480 px for SD. Use the episode's original 4:3 broadcast image. Avoid added bars, spoilers, title cards, subtitles and watermarks.",
  generalGuidelines:"No spoilers, nudity, vulgarity, unrelated logos or watermarks. Do not stretch or upscale artwork; crop larger images and use only sufficiently large sources. Where artwork contains text, choose the correct primary language when uploading."
 },
 nl:{
  privacyPill:"Bestanden blijven op je apparaat",tvdbRules:"TheTVDB-richtlijnen ↗",languageLabel:"Taal",stepImage:"01 / AFBEELDING",fileStateEmpty:"Nog geen bestand",fileStateLoaded:"Afbeelding geladen",addImage:"Afbeelding toevoegen",dropOrBrowse:"Sleep hierheen of blader",removeImage:"Afbeelding verwijderen",stepPreset:"02 / TVDB-PRESET",chooseImageType:"Kies een afbeeldingstype",morePresets:"+ Meer TheTVDB-formaten",fewerPresets:"− Minder formaten",customSize:"Aangepast formaat",customRatio:"eigen verhouding",width:"Breedte",height:"Hoogte",applySize:"Formaat toepassen",qualityTitle:"Behoud de oorspronkelijke kwaliteit",qualityCopy:"PNG-codering is verliesvrij. JPEG is verliesgevend. Bijsnijden of verkleinen verandert pixels; kleine bronafbeeldingen worden nooit stilzwijgend vergroot.",
  pageTitle:"Artwork precies uitsnijden",pageIntro:"Kies een preset, bepaal de uitsnede en exporteer.",localBadge:"⌘ &nbsp;Lokaal verwerkt",centerImage:"Centreer afbeelding",centered:"Gecentreerd",moved:"Verplaatst",canvasReady:"Je canvas staat klaar",canvasHint:"Voeg links een afbeelding toe<br>om de uitsnede te bepalen.",dragToMove:"Sleep om te verschuiven",stageCaption:"Sleep om te verschuiven · centreer exact met de knop",position:"POSITIE",nudgeHint:"Verplaats stap voor stap",zoom:"ZOOM",choosePresetGuideline:"Kies een preset voor de richtlijnen",guidelineIntro:"TheTVDB-afmetingen en aandachtspunten verschijnen hier.",viewRules:"Bekijk regels ↗",generalRules:"Algemene richtlijnen ↗",customPreset:"Aangepast formaat",customGuideline:"Dit zijn aangepaste afmetingen, geen officiële TheTVDB-preset. Controleer de gekoppelde artworkregels voor je uploadt.",customTitle:"Aangepaste afmetingen ingesteld",stepOutput:"03 / UITVOER",canvasSize:"CANVASFORMAAT",exactPixels:"pixels · exact",checksTitle:"Controle",sourceResolution:"Bronresolutie",alignment:"Uitlijning",fileSize:"Bestandsgrootte bron",addImageCheck:"Voeg een afbeelding toe",centeredOnCanvas:"Gecentreerd in het canvas",tvdbLimit:"TheTVDB-uploadlimiet: 10 MB",tooSmallCover:"Te klein voor deze uitsnede · kies een grotere bron",tooSmallContain:"Bronafmetingen zijn kleiner dan het TheTVDB-minimum",sourceDimensions:"{width} × {height} px · niet opgeschaald",exactlyCentered:"Exact gecentreerd",imageMoved:"Afbeelding is verschoven",under10:"{size} · minder dan 10 MB",checkExportSize:"{size} · controleer bestandsgrootte na export",
  seasonLabel:"Seizoenslabel",addSeasonLabel:"Seizoenslabel toevoegen",seasonGuidance:"Een label alleen maakt artwork niet seizoensspecifiek. Gebruik relevante seizoensbeelden of een serielogo; seizoen 1 is een uitzondering.",autoStyle:"Zoek een rustige plek en passend contrast",seasonNumber:"Seizoennummer",seasonPrefix:"Seizoen",labelPosition:"Positie van label",textColor:"Tekstkleur",badgeColor:"Labelkleur",typeStyle:"Letterstijl",position_bottom_left:"Linksonder",position_bottom_center:"Midden onder",position_bottom_right:"Rechtsonder",position_top_left:"Linksboven",position_top_center:"Midden boven",position_top_right:"Rechtsboven",autoStatus:"Geplaatst op {position}; kleuren afgestemd op dat gebied.",autoNeedsImage:"Voeg eerst een afbeelding toe om een rustige plek te vinden.",autoFailed:"Deze afbeelding kon niet worden bekeken. Kies zelf een positie.",
  exportTitle:"Exporteren",fileFormat:"Bestandsformaat",pngOption:"PNG · verliesvrij",jpegOption:"JPEG · kleiner bestand",formatPng:"PNG bewaart transparantie en voegt geen coderingsverlies toe. Bijsnijden en verkleinen kunnen pixels wel veranderen.",formatJpeg:"JPEG is verliesgevend en ondersteunt geen transparantie. PNG-codering is verliesvrij.",formatPngRequired:"Voor deze preset vereist TheTVDB transparante PNG-artwork. JPEG is uitgeschakeld.",jpegQuality:"JPEG-kwaliteit",transparentBackground:"Achtergrond bij transparantie",download:"↓ &nbsp;Download {format}",addImageToExport:"Voeg een afbeelding toe om te exporteren.",upscaleBlocked:"De bron zou opgeschaald moeten worden. TheTVDB raadt dat af; kies een grotere afbeelding.",underfilledSource:"Een grotere bron is nodig om aan de minimale TheTVDB-afmetingen te voldoen.",readyToExport:"Klaar om te exporteren als {format}.",sourceFileBig:"De bron is groter dan 10 MB. Controleer de bestandsgrootte na export.",chooseImageError:"Kies een PNG-, JPG-, WebP- of AVIF-afbeelding.",openImageError:"Deze afbeelding kan niet worden geopend.",customSizeError:"Kies een breedte en hoogte tussen 1 en 12.000 pixels.",customTooLarge:"Dit canvas is groter dan 40 megapixels. Kies kleinere afmetingen.",preparing:"Bestand wordt klaargemaakt…",exportFailed:"Exporteren is mislukt. Probeer een andere afbeelding.",downloaded:"Gedownload · {size} · {width} × {height} px.",downloadedTooBig:"Gedownload · {size}. Dit overschrijdt de TheTVDB-uploadlimiet van 10 MB.",privacyTitle:"Privé by design",privacyCopy:"Afbeeldingen worden in je browser verwerkt en nooit geüpload.",footerCopy:"Gemaakt voor TheTVDB-artwork · TheTVDB bepaalt wat wordt toegelaten.",
  "preset_poster":"Poster","preset_season-poster":"Seizoenposter","preset_background":"Achtergrond","preset_clearlogo":"ClearLogo","preset_banner":"Banner","preset_icon":"Pictogram","preset_clearart":"ClearArt","preset_episode-hd":"Aflevering · HD","preset_episode-sd":"Aflevering · SD",
  "guide_poster":"680 × 1000 px. Gebruik een serieposter die de hele serie weergeeft, niet één seizoen of aflevering. Rek de afbeelding niet uit en schaal haar niet op.","guide_season-poster":"680 × 1000 px. Vermeld het seizoen en gebruik seizoensspecifieke beelden of een serielogo. Seizoen 1 hoeft niet als seizoen herkenbaar te zijn; afgebeelde acteurs moeten bij dat seizoen horen.","guide_background":"1920 × 1080 px. Vul het kader met uniek artwork. Voeg geen randen, maskers of vignetten toe en plaats geen poster op een egale achtergrond. Vermijd spoilers en watermerken.","guide_clearlogo":"800 × 310 px · alleen transparante PNG. Centreer het serie- of filmlogo met 10 px marge; vul maximaal 780 × 290 px zonder vervorming. Het logo moet zichtbaar blijven op lichte en donkere achtergronden.","guide_banner":"758 × 140 px. Houd alle logotekst leesbaar en volledig zichtbaar. Laat bij een lege banner links ruimte voor automatisch toegevoegde tekst van TheTVDB.","guide_icon":"1024 × 1024 px. Centreer het artwork en benut het vierkante vlak zonder logo's af te snijden of een poster uit te rekken. Controleer zichtbaarheid op lichte en donkere achtergronden.","guide_clearart":"1000 × 562 px · alleen transparante PNG. Gebruik herkenbare personages of voorwerpen en het serielogo. Geen egale achtergrond, extra tekst of afgesneden logo; behoud schone transparantie.","guide_episode-hd":"640 × 360 px voor HD. Gebruik een uniek beeld dat de aflevering weergeeft. Vermijd spoilers, titelkaarten, ondertiteling en watermerken; behoud de oorspronkelijke verhouding.","guide_episode-sd":"640 × 480 px voor SD. Gebruik het oorspronkelijke 4:3-uitzendbeeld van de aflevering. Voeg geen balken toe en vermijd spoilers, titelkaarten, ondertiteling en watermerken.",
  generalGuidelines:"Geen spoilers, naaktheid, grofheid, irrelevante logo's of watermerken. Rek artwork niet uit en schaal het niet op; snijd grotere beelden bij en gebruik alleen bronnen met voldoende resolutie. Kies bij tekst in de afbeelding de juiste primaire taal wanneer je uploadt."
 }
};

Object.assign(COPY.en,{boardAria:"Drag the image or use the arrow keys to move the crop",up:"Up",left:"Left",down:"Down",right:"Right",styleModern:"Modern",styleClassic:"Classic",styleCondensed:"Condensed",transparency:"Transparency",transparencyOptional:"Only required for ClearLogo and ClearArt",transparencyOk:"Transparent pixels detected in the source",transparencyMissing:"The source appears opaque. Choose a PNG with actual transparency.",generalGuidelines:"No spoilers, nudity, vulgarity, unrelated logos or watermarks. Do not stretch or upscale; crop larger images and use sufficiently large sources. Avoid duplicates or minor variants, and keep season or episode text off series-level art. If text appears, select its primary language when uploading. TheTVDB limits uploads to three images per type for each series, season or movie."});
Object.assign(COPY.nl,{boardAria:"Sleep de afbeelding of gebruik de pijltjestoetsen om de uitsnede te verplaatsen",up:"Omhoog",left:"Naar links",down:"Omlaag",right:"Naar rechts",styleModern:"Modern",styleClassic:"Klassiek",styleCondensed:"Compact",transparency:"Transparantie",transparencyOptional:"Alleen nodig voor ClearLogo en ClearArt",transparencyOk:"Transparante pixels gevonden in de bron",transparencyMissing:"De bron lijkt ondoorzichtig. Kies een PNG met echte transparantie.",generalGuidelines:"Geen spoilers, naaktheid, grofheid, irrelevante logo's of watermerken. Rek niet uit en schaal niet op; snijd grotere beelden bij en gebruik bronnen met voldoende resolutie. Vermijd duplicaten en kleine varianten, en zet geen seizoens- of afleveringstekst op serie-artwork. Selecteer bij tekst de primaire taal wanneer je uploadt. TheTVDB staat maximaal drie afbeeldingen per type per serie, seizoen of film toe."});

Object.assign(COPY.en,{
 themeDarkLabel:"Switch to dark mode",themeLightLabel:"Switch to light mode",
 formatPng:"PNG keeps transparency. JPEG fills transparent areas with a background color and is available for presets that do not require transparency.",formatJpeg:"JPEG is smaller but lossy. Any transparent areas are filled with the selected background color.",formatPngRequired:"ClearLogo and ClearArt require PNG transparency. JPEG is unavailable for these presets; choose another preset to export JPEG.",
 clearlogoSummary:"ClearLogo has strict transparency and alignment requirements. Use this checklist to prepare a file that is ready to upload.",clearlogoChecklist:"ClearLogo upload checklist",clearlogoIntro:"Check every point before exporting and uploading.",
 clearlogoCanvasTitle:"Canvas and source size",clearlogoCanvasCopy:"800 × 310 px is the base size. Export at the highest resolution supported by the visible logo, keeping the same aspect ratio. Margins and outlines scale with the export.",
 clearlogoAlphaTitle:"Real transparency",clearlogoAlphaCopy:"Use a PNG with transparent pixels around the logo. A checkerboard is only a preview; it does not prove that the source is transparent.",
 clearlogoCenterTitle:"Center and size the visible logo",clearlogoCenterCopy:"Center the non-transparent artwork, not the file edges. Fill the 780 × 290 px safe area as much as possible without stretching; keep the logo itself out of the 10 px gutter. A drop shadow or glow may extend into the gutter.",
 clearlogoSizeTitle:"Keep the original scale",clearlogoSizeCopy:"Use a crisp, sufficiently large source. Do not enlarge or distort it; crop a larger image if needed.",
 clearlogoContrastTitle:"Check both backgrounds",clearlogoContrastCopy:"Make sure the logo is easy to see on light and dark backgrounds. Keep the background transparent; an outline or glow can help. Avoid pure white or pure black logos.",
 clearlogoContentTitle:"Keep it relevant",clearlogoContentCopy:"Use only the series or movie logo. No spoilers, nudity, vulgarity, watermarks, unrelated logos, or extra text. Keep season/episode text off series-level artwork. Avoid duplicates and minor variants.",
 clearlogoLanguageTitle:"Language and upload limit",clearlogoLanguageCopy:"Select the primary language when the logo contains text. TheTVDB allows at most 3 ClearLogo images per series, season, or movie.",
 clearlogoFootnote:"Keep the exported PNG under TheTVDB's 10 MB upload limit."
});
Object.assign(COPY.nl,{
 themeDarkLabel:"Schakel naar donkere modus",themeLightLabel:"Schakel naar lichte modus",
 formatPng:"PNG behoudt transparantie. JPEG vult transparante delen met een achtergrondkleur en is beschikbaar bij presets die geen transparantie vereisen.",formatJpeg:"JPEG is kleiner maar verliesgevend. Transparante delen worden gevuld met de gekozen achtergrondkleur.",formatPngRequired:"ClearLogo en ClearArt vereisen een transparante PNG. JPEG is voor deze presets niet beschikbaar; kies een andere preset om als JPEG te exporteren.",
 clearlogoSummary:"Voor ClearLogo gelden strikte eisen voor transparantie en uitlijning. Met deze checklist maak je het bestand klaar voor upload.",clearlogoChecklist:"ClearLogo-uploadchecklist",clearlogoIntro:"Loop alle punten na voordat je exporteert en uploadt.",
 clearlogoCanvasTitle:"Canvas- en bronformaat",clearlogoCanvasCopy:"800 × 310 px is het basisformaat. Exporteer op de hoogste resolutie die het zichtbare logo toelaat, met dezelfde beeldverhouding. Marges en omlijning schalen mee met de export.",
 clearlogoAlphaTitle:"Echte transparantie",clearlogoAlphaCopy:"Gebruik een PNG met transparante pixels rondom het logo. Een schaakbord is alleen een voorbeeldweergave; het bewijst niet dat de bron transparant is.",
 clearlogoCenterTitle:"Centreer en schaal het zichtbare logo",clearlogoCenterCopy:"Centreer het niet-transparante artwork, niet de randen van het bronbestand. Vul het veilige vlak van 780 × 290 px zo veel mogelijk zonder uitrekken; houd het logo zelf buiten de marge van 10 px. Een schaduw of gloed mag wel in die marge vallen.",
 clearlogoSizeTitle:"Behoud de oorspronkelijke schaal",clearlogoSizeCopy:"Gebruik een scherpe bron met voldoende pixels. Vergroot of vervorm die niet; snijd een grotere afbeelding indien nodig bij.",
 clearlogoContrastTitle:"Controleer lichte en donkere achtergronden",clearlogoContrastCopy:"Zorg dat het logo op beide goed zichtbaar is. Behoud een transparante achtergrond; een omlijning of gloed kan helpen. Vermijd volledig witte of zwarte logo's.",
 clearlogoContentTitle:"Gebruik alleen relevant artwork",clearlogoContentCopy:"Gebruik alleen het serie- of filmlogo; geen spoilers, naaktheid, grofheid, watermerken, irrelevante logo's of extra tekst. Geen seizoens-/afleveringstekst op serie-artwork. Vermijd duplicaten en kleine varianten.",
 clearlogoLanguageTitle:"Taal en uploadlimiet",clearlogoLanguageCopy:"Kies bij tekst de primaire taal. TheTVDB staat maximaal 3 ClearLogo-afbeeldingen per serie, seizoen of film toe.",
 clearlogoFootnote:"Houd de geëxporteerde PNG onder de uploadlimiet van 10 MB van TheTVDB."
});

Object.assign(COPY.en,{
 stepImage:"1 / ADD IMAGE",stepPreset:"2 / CHOOSE FORMAT",stepOutput:"3 / EXPORT",
 canvasHint:"Drop an image here<br>or use Add an image."
});
Object.assign(COPY.nl,{
 stepImage:"1 / AFBEELDING",stepPreset:"2 / KIES FORMAAT",stepOutput:"3 / EXPORTEREN",
 canvasHint:"Sleep een afbeelding hierheen<br>of gebruik Afbeelding toevoegen."
});
Object.assign(COPY.en,{position_custom:"Custom position",dragLabelHint:"Drag the label on the poster to place it exactly where it fits.",transparentBadge:"Transparent badge background",allowUpscale:"Resize anyway (not for TheTVDB)",upscaleNote:"This happens locally and adds pixels, but cannot restore detail. TheTVDB does not allow upscaled artwork.",upscaleWarning:"Resized upward. TheTVDB does not allow upscaled artwork.",upscaleRequired:"This crop needs more pixels. Choose a larger source or explicitly allow resizing.",stampAria:"Drag the season label, or use the arrow keys to move it."});
Object.assign(COPY.nl,{position_custom:"Vrij plaatsen",dragLabelHint:"Sleep het label op de poster naar de plek waar het het beste past.",transparentBadge:"Transparante labelachtergrond",allowUpscale:"Toch vergroten (niet voor TheTVDB)",upscaleNote:"Dit gebeurt lokaal en voegt pixels toe, maar herstelt geen details. TheTVDB staat opgeschaald artwork niet toe.",upscaleWarning:"Opgeschaald. TheTVDB staat dit artwork niet toe.",upscaleRequired:"Deze uitsnede heeft meer pixels nodig. Kies een grotere bron of schakel vergroten bewust in.",stampAria:"Sleep het seizoenslabel of verplaats het met de pijltjestoetsen."});
Object.assign(COPY.en,{pageTitle:"Prepare your artwork",pageIntro:"Choose a size, place the image and check the result.",qualityCopy:"PNG avoids extra encoding loss. Resizing changes pixels and cannot create new detail.","guide_poster":"680 × 1000 px. Choose artwork that represents the entire series. Keep text and key details inside the frame.","guide_season-poster":"680 × 1000 px. Use imagery that fits the season. Place the season label where it stays clear of the title and main subject."});
Object.assign(COPY.nl,{pageTitle:"Maak je artwork klaar",pageIntro:"Kies een formaat, plaats de afbeelding en controleer het resultaat.",qualityCopy:"PNG voegt geen coderingsverlies toe. Vergroten verandert pixels en creëert geen nieuwe details.","guide_poster":"680 × 1000 px. Kies artwork dat de hele serie weergeeft. Houd tekst en belangrijke details binnen het kader.","guide_season-poster":"680 × 1000 px. Gebruik passend beeld voor dit seizoen. Zet het seizoenslabel vrij van de titel en het hoofdonderwerp."});

Object.assign(COPY.en,{previewBackground:"Test background",backgroundChecker:"Checkerboard",backgroundWhite:"White",backgroundBlack:"Black",previewOnly:"Preview only; PNG stays transparent.",fitLogo:"Fit & center logo",safeArea:"Visible logo / safe area",safeAreaOk:"{width} × {height} px · within 780 × 290 px, including the outline",safeAreaBad:"The visible logo exceeds the safe area.",logoContrast:"Logo contrast",outlineLabel:"Optional outline",outlineNone:"None",outlineAuto:"Automatic · light or dark",outlineBlack:"Black",outlineWhite:"White",outlineDual:"White + black · both backgrounds",outlineWidth:"Outline width",outlineHelp:"Follows the visible edges, including inside letters. Included in the export. For both light and dark backgrounds, use the double outline and inspect the preview.",emptyArtwork:"This image has no visible artwork. Choose another image."});
Object.assign(COPY.nl,{previewBackground:"Testachtergrond",backgroundChecker:"Schaakbord",backgroundWhite:"Wit",backgroundBlack:"Zwart",previewOnly:"Alleen voorbeeld; PNG blijft transparant.",fitLogo:"Pas en centreer logo",safeArea:"Zichtbaar logo / veilige ruimte",safeAreaOk:"{width} × {height} px · binnen 780 × 290 px, inclusief omlijning",safeAreaBad:"Het zichtbare logo valt buiten de veilige ruimte.",logoContrast:"Logocontrast",outlineLabel:"Optionele omlijning",outlineNone:"Geen",outlineAuto:"Automatisch · licht of donker",outlineBlack:"Zwart",outlineWhite:"Wit",outlineDual:"Wit + zwart · beide achtergronden",outlineWidth:"Dikte omlijning",outlineHelp:"Volgt de zichtbare randen, ook binnen letters. Wordt mee geëxporteerd. Gebruik voor lichte én donkere achtergronden de dubbele omlijning en controleer het voorbeeld.",emptyArtwork:"Deze afbeelding bevat geen zichtbaar artwork. Kies een andere afbeelding."});

Object.assign(COPY.en,{pageTitle:"Artwork editor",pageIntro:"Your workspace for TheTVDB artwork.",toolsTitle:"ARTWORK SETTINGS",localBadge:"Everything stays on your device",canvasReady:"Start with an image",canvasHint:"Drop a file onto this workspace<br>or choose one from your device.",browseImage:"Choose an image",stageCaption:"Drag to reposition · arrow keys to fine-tune"});
Object.assign(COPY.nl,{pageTitle:"Artwork editor",pageIntro:"Je werkruimte voor TheTVDB-artwork.",toolsTitle:"INSTELLINGEN",localBadge:"Alles blijft op je apparaat",canvasReady:"Begin met een afbeelding",canvasHint:"Sleep een bestand naar deze werkruimte<br>of kies er één op je apparaat.",browseImage:"Kies een afbeelding",stageCaption:"Sleep om te verplaatsen · pijltjestoetsen voor precisie"});

Object.assign(COPY.en,{exportResolution:"Export resolution",resolutionAuto:"Automatic · highest source resolution",resolutionBase:"1× · base size",resolutionHelp:"{width} × {height} px · {multiple}× base size. Automatic keeps the highest resolution supported by this crop, with the same aspect ratio and without enlarging the source (up to 12,000 px per side / 40 MP).",outputMultiple:"pixels · {multiple}× base size",baseDimensions:"{width} × {height} px · base",qualityCopy:"All image types keep the highest resolution supported by the source and crop, with the same aspect ratio. PNG avoids extra encoding loss. Enlarging cannot create new detail.","guide_episode-hd":"640 × 360 px is the HD base size (16:9). Export keeps the highest resolution supported by the source and crop, with the same aspect ratio. Use a unique episode image; avoid spoilers, title cards, subtitles and watermarks."});
Object.assign(COPY.nl,{exportResolution:"Exportresolutie",resolutionAuto:"Automatisch · hoogste bronresolutie",resolutionBase:"1× · basisformaat",resolutionHelp:"{width} × {height} px · {multiple}× basisformaat. Automatisch behoudt de hoogste resolutie die deze uitsnede toelaat, met dezelfde beeldverhouding en zonder de bron te vergroten (maximaal 12.000 px per zijde / 40 MP).",outputMultiple:"pixels · {multiple}× basisformaat",baseDimensions:"{width} × {height} px · basis",qualityCopy:"Alle afbeeldingstypen behouden de hoogste resolutie die de bron en uitsnede toelaten, met dezelfde beeldverhouding. PNG voegt geen coderingsverlies toe. Vergroten creëert geen nieuwe details.","guide_episode-hd":"640 × 360 px is het HD-basisformaat (16:9). De export behoudt de hoogste resolutie die de bron en uitsnede toelaten, met dezelfde beeldverhouding. Gebruik een uniek afleveringsbeeld; vermijd spoilers, titelkaarten, ondertiteling en watermerken."});

Object.assign(COPY.en,{chooseImageError:"Choose a PNG, JPG, WebP, AVIF or JXL image.",loadingImage:"Opening image…"});
Object.assign(COPY.nl,{chooseImageError:"Kies een PNG-, JPG-, WebP-, AVIF- of JXL-afbeelding.",loadingImage:"Afbeelding wordt geopend…"});
Object.assign(COPY.en,{
 chooseFormatTitle:"TheTVDB format",presetGuidance:"Preset guidelines",rulesLabel:"TheTVDB guidelines",previewLabel:"Artwork preview",controlsLabel:"Artwork controls",
 centerCrop:"Center",zoomIn:"Zoom in",zoomOut:"Zoom out",canvasIntro:"Drop an image here or choose a file from your device.",replaceImage:"Replace image",
 previousSeason:"Previous season",nextSeason:"Next season",labelPosition:"Position",autoPlaceLabel:"Auto position and colors",labelMoveHint:"Drag the label to place it anywhere.",
 downloadLabel:"Download {format}",resolutionAutoShort:"Automatic",autoResolutionNote:"Highest resolution without upscaling",enoughResolution:"Source large enough",needsAttention:"Review checks"
});
Object.assign(COPY.nl,{
 chooseFormatTitle:"TheTVDB-formaat",presetGuidance:"Richtlijnen voor dit formaat",rulesLabel:"TheTVDB-richtlijnen",previewLabel:"Voorbeeld van het artwork",controlsLabel:"Artwork-instellingen",
 centerCrop:"Centreren",checksTitle:"Controles",seasonNumber:"Seizoen",exportResolution:"Resolutie",fileFormat:"Bestandstype",zoomIn:"Inzoomen",zoomOut:"Uitzoomen",canvasIntro:"Sleep een afbeelding hierheen of kies een bestand op je apparaat.",replaceImage:"Afbeelding vervangen",
 previousSeason:"Vorig seizoen",nextSeason:"Volgend seizoen",labelPosition:"Positie",autoPlaceLabel:"Automatisch plaatsen en kleuren",labelMoveHint:"Sleep het label naar de gewenste plek.",
 downloadLabel:"Download {format}",resolutionAutoShort:"Automatisch",autoResolutionNote:"Hoogste resolutie zonder opschalen",enoughResolution:"Bron groot genoeg",needsAttention:"Bekijk de controles"
});

const state={preset:PRESETS[0],custom:false,file:null,image:null,url:null,loading:false,hasTransparency:false,hasArtwork:false,alphaBounds:null,framingBounds:null,outlineColor:"black",renderKey:null,shiftX:0,shiftY:0,zoom:1,dragging:false,pointerX:0,pointerY:0,stampX:.05,stampY:.05,stampDragging:false,stampPointerX:0,stampPointerY:0,language:"en"};
let imageLoad;
let sourceRevision=0, exportJob=null;
let paintFrame=null, needsLayout=false;
const previewLayers={};
const $=(s)=>document.querySelector(s);
const ui={
 input:$("#file-input"),drop:$("#drop-zone"),fileState:$("#file-state"),fileDetails:$("#file-details"),fileName:$("#file-name"),fileSize:$("#file-size"),remove:$("#remove-image"),language:$("#language-select"),theme:$("#theme-toggle"),
 presetGrid:$("#preset-grid"),more:$("#more-presets"),extra:$("#extra-presets"),customW:$("#custom-width"),customH:$("#custom-height"),applyCustom:$("#apply-custom"),
 presetName:$("#selected-preset-name"),presetIcon:$("#selected-preset-icon"),dimensions:$("#selected-dimensions"),outputSize:$("#output-size"),outputScale:$("#output-scale"),resolutionOptions:$("#export-resolution-options"),exportResolution:$("#export-resolution"),resolutionHelp:$("#export-resolution-help"),
 stage:$("#stage"),board:$("#artboard"),image:$("#preview-image"),empty:$("#empty-state"),safe:$("#logo-safe-area"),stamp:$("#season-stamp"),dragHint:$("#drag-hint"),
 centerStatus:$("#center-status"),centerText:$("#center-status-text"),center:$("#center-image"),zoom:$("#zoom-slider"),zoomValue:$("#zoom-value"),
 fit:$("#fit-logo"),previewBackground:$("#preview-background"),contrastPanel:$("#logo-contrast-panel"),outline:$("#logo-outline"),outlineWidth:$("#outline-width"),outlineWidthValue:$("#outline-width-value"),safeCheck:$("#safe-area-check"),safeCopy:$("#safe-area-copy"),
 resolution:$("#resolution-check"),resolutionText:$("#resolution-copy"),transparency:$("#transparency-check"),transparencyText:$("#transparency-copy"),alignment:$("#alignment-check"),alignmentText:$("#alignment-copy"),limit:$("#file-limit-check"),limitText:$("#file-limit-copy"),
 guide:$("#guideline-card"),guideTitle:$("#guideline-title"),guideCopy:$("#guideline-copy"),guideLink:$("#guideline-link"),clearlogoGuide:$("#clearlogo-guide"),
 seasonPanel:$("#season-panel"),seasonToggle:$("#season-toggle"),seasonNumber:$("#season-number"),stampPosition:$("#stamp-position"),stampColor:$("#stamp-color"),stampBackground:$("#stamp-background-color"),stampTransparent:$("#stamp-transparent"),stampStyle:$("#stamp-style"),autoStyle:$("#auto-season-style"),autoStatus:$("#season-auto-status"),upscaleOption:$("#upscale-option"),allowUpscale:$("#allow-upscale"),
 format:$("#format-select"),formatNote:$("#format-note"),jpegOptions:$("#jpeg-options"),jpegQuality:$("#jpeg-quality"),jpegQualityValue:$("#jpeg-quality-value"),jpegBackground:$("#jpeg-background"),
 download:$("#download-button"),message:$("#export-message")
};

const studio=setupStudio(ui,t);

function t(key,values={}){
 let text=COPY[state.language]?.[key]??COPY.en[key]??key;
 for(const [name,value] of Object.entries(values))text=text.split("{"+name+"}").join(String(value));
 return text;
}
function presetById(id){return PRESETS.find((p)=>p.id===id)}
function presetLabel(p){return t("preset_"+p.id)}
function bytesLabel(n){
 const locale=state.language==="nl"?"nl-NL":"en-US";
 return n<1024*1024?new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(Math.max(1,Math.round(n/1024)))+" KB":new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1}).format(n/(1024*1024))+" MB";
}
function makePresetButton(p){
 const b=document.createElement("button");b.type="button";b.className="preset-card";b.dataset.preset=p.id;b.setAttribute("aria-pressed",state.preset.id===p.id?"true":"false");
 const mini=document.createElement("span");mini.className="preset-mini "+p.shape;mini.setAttribute("aria-hidden","true");
 const text=document.createElement("span");text.className="preset-text";const title=document.createElement("strong");title.textContent=presetLabel(p);
 const size=document.createElement("small");size.textContent=p.width+" × "+p.height;text.append(title,size);b.append(mini,text);b.addEventListener("click",()=>choosePreset(p));return b;
}
function renderPresets(){
 ui.presetGrid.replaceChildren();ui.extra.replaceChildren();ui.presetGrid.setAttribute("aria-label",t("chooseImageType"));
 ["poster","season-poster","background","clearlogo"].forEach((id)=>ui.presetGrid.append(makePresetButton(presetById(id))));
 ["banner","icon","clearart","episode-hd","episode-sd"].forEach((id)=>ui.extra.append(makePresetButton(presetById(id))));
 document.querySelectorAll(".preset-card").forEach((b)=>{const active=b.dataset.preset===state.preset.id;b.classList.toggle("selected",active);b.setAttribute("aria-pressed",String(active))});
}
function choosePreset(p){
 state.preset=p;state.custom=false;state.shiftX=0;state.shiftY=0;state.zoom=1;ui.allowUpscale.checked=false;ui.seasonPanel.hidden=p.id!=="season-poster";
 if(p.id==="season-poster")ui.seasonToggle.checked=true;renderPresets();studio.closePresets();updateFormat();paint();if(p.id==="season-poster")autoSeasonStyle();
}
function updatePresetInfo(g){
 const p=state.preset;studio.syncPreset(p,state.custom?t("customPreset"):presetLabel(p),state.hasTransparency||p.mode==="contain");
 const output=exportDimensions(g),display={...output,multiple:new Intl.NumberFormat(state.language,{maximumFractionDigits:3}).format(output.multiple)};
 ui.dimensions.textContent=output.width+" × "+output.height+" px"+(p.preserveResolution?" · "+display.multiple+"×":"");ui.outputSize.innerHTML=output.width+" <i>×</i> "+output.height;ui.outputScale.textContent=p.preserveResolution?t("outputMultiple",display):t("exactPixels");ui.seasonPanel.hidden=p.id!=="season-poster";
 ui.resolutionOptions.hidden=!p.preserveResolution;ui.resolutionHelp.textContent=t("resolutionHelp",display);
 ui.guideTitle.textContent=state.custom?t("customTitle"):p.width+" × "+p.height+" px · "+presetLabel(p);
 ui.clearlogoGuide.hidden=state.custom||p.id!=="clearlogo";
 ui.guideCopy.textContent=state.custom?t("customGuideline"):p.id==="clearlogo"?t("clearlogoSummary"):t("guide_"+p.id);
 ui.guideLink.href="https://support.thetvdb.com/kb/faq.php?id="+(state.custom?"1":p.faq);ui.guideLink.textContent=state.custom?t("generalRules"):t("viewRules");ui.guide.classList.remove("warning","error");
}
function outlineRadius(){return state.hasTransparency&&ui.outline.value!=="none"?Number(ui.outlineWidth.value)*(ui.outline.value==="dual"?2:1):0}
function geometry(){
 if(!state.image)return null;
 const p=state.preset,w=p.width,h=p.height,sw=state.image.naturalWidth,sh=state.image.naturalHeight;
 const bounds=p.id==="clearlogo"?(state.framingBounds||state.alphaBounds||{left:0,top:0,right:sw,bottom:sh}):{left:0,top:0,right:sw,bottom:sh};
 const contentW=bounds.right-bounds.left,contentH=bounds.bottom-bounds.top;
 const radius=p.id==="clearlogo"?outlineRadius():0;
 const idealScale=p.mode==="contain"?Math.min((w-2*((p.gutter||0)+radius))/contentW,(h-2*((p.gutter||0)+radius))/contentH):Math.max(w/sw,h/sh);
 let base=idealScale;if(p.mode==="contain"&&!ui.allowUpscale.checked)base=Math.min(1,base);
 const maxZoom=p.mode==="contain"?Math.min(3,idealScale/base,ui.allowUpscale.checked?Infinity:1/base):Math.max(1,Math.min(3,1/base));
 state.zoom=Math.max(p.mode==="contain"?.1:1,Math.min(state.zoom,maxZoom));
 const scale=base*state.zoom,dw=sw*scale,dh=sh*scale;
 const originX=p.id==="clearlogo"?(w-contentW*scale)/2-bounds.left*scale:(w-dw)/2;
 const originY=p.id==="clearlogo"?(h-contentH*scale)/2-bounds.top*scale:(h-dh)/2;
 let x=originX+state.shiftX,y=originY+state.shiftY;
 if(p.mode==="cover"){x=Math.min(0,Math.max(w-dw,x));y=Math.min(0,Math.max(h-dh,y))}
 else if(p.id==="clearlogo"){
  const gutter=(p.gutter||0)+radius,minX=gutter-bounds.left*scale,maxX=w-gutter-bounds.right*scale,minY=gutter-bounds.top*scale,maxY=h-gutter-bounds.bottom*scale;
  x=Math.min(maxX,Math.max(minX,x));y=Math.min(maxY,Math.max(minY,y));
 }else{const gutter=p.gutter||0;x=Math.min(w-gutter-dw,Math.max(gutter,x));y=Math.min(h-gutter-dh,Math.max(gutter,y))}
 return {w,h,sw,sh,scale,dw,dh,x,y,base,idealScale,maxZoom,mode:p.mode,contentBounds:bounds,originX,originY};
}
function constrainPosition(){const g=geometry();if(!g)return;state.shiftX=g.x-g.originX;state.shiftY=g.y-g.originY}
function exportDimensions(g=geometry()){
 const p=state.preset;
 let steps=1,divisor=1;
 if(p.preserveResolution&&ui.exportResolution.value==="auto"&&g&&state.hasArtwork){
  // Reduced ratio units allow intermediate resolutions with exact integer pixels.
  // Transparent file padding must not inflate the visible logo's resolution.
  let remainder=p.height;divisor=p.width;
  while(remainder){const next=divisor%remainder;divisor=remainder;remainder=next}
  const sourceLimit=1/g.scale;
  const canvasLimit=Math.min(12000/p.width,12000/p.height,Math.sqrt(40000000/(p.width*p.height)));
  steps=Math.max(divisor,Math.floor(Math.min(sourceLimit,canvasLimit)*divisor+1e-9));
 }
 return {width:(p.width/divisor)*steps,height:(p.height/divisor)*steps,multiple:steps/divisor};
}
function sizeBoard(){
 const ratio=state.preset.width/state.preset.height;
 studio.setPortraitLayout(ratio);
 const style=getComputedStyle(ui.stage);
 const caption=ui.stage.querySelector('.stage-caption');
 const captionHeight=caption ? caption.getBoundingClientRect().height+parseFloat(getComputedStyle(caption).marginTop) : 0;
 const maxW=Math.max(1,ui.stage.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight));
 const maxH=Math.max(1,ui.stage.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-captionHeight);
 let w=Math.min(maxW,maxH*ratio),h=w/ratio;if(h>maxH){h=maxH;w=h*ratio}ui.board.style.width=Math.round(w)+"px";ui.board.style.height=Math.round(h)+"px";
 ui.board.classList.toggle("compact-empty",h<260||w<220);ui.board.classList.toggle("tiny-empty",h<100||w<140);
}
function hexRgba(hex,alpha){
 const parts=String(hex).replace("#","").match(/^([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
 return parts?"rgba("+parseInt(parts[1],16)+","+parseInt(parts[2],16)+","+parseInt(parts[3],16)+","+alpha+")":"rgba(23,20,28,"+alpha+")";
}
function stampPlacement(){return {position:ui.stampPosition.value,x:state.stampX,y:state.stampY}}
function stampCoordinates(w,h,bw,bh,placement=stampPlacement()){
 const pos=placement.position,margin=w*.05;
 if(pos==="custom")return {x:Math.max(0,Math.min(w-bw,placement.x*w)),y:Math.max(0,Math.min(h-bh,placement.y*h))};
 return {x:pos.endsWith("center")?(w-bw)/2:pos.endsWith("right")?w-margin-bw:margin,y:pos.startsWith("top")?margin:h-margin-bh};
}
function stampPreview(){
 studio.syncSeason();
 const shown=state.preset.id==="season-poster"&&ui.seasonToggle.checked;ui.stamp.hidden=!shown;if(!shown)return;
 const n=Math.max(0,Math.min(99,Number(ui.seasonNumber.value)||0));ui.seasonNumber.value=String(n);ui.stamp.textContent=t("seasonPrefix")+" "+n;
 ui.stamp.className="season-stamp"+(ui.stampTransparent.checked?" transparent":"");ui.stamp.style.color=ui.stampColor.value;ui.stamp.style.backgroundColor=ui.stampTransparent.checked?"transparent":hexRgba(ui.stampBackground.value,.92);
 const fonts={sans:'Arial,"Segoe UI",sans-serif',serif:'Georgia,"Times New Roman",serif',condensed:'"Arial Narrow",Arial,sans-serif'};
 ui.stamp.style.fontFamily=fonts[ui.stampStyle.value]||fonts.sans;ui.stamp.style.fontSize=(state.preset.width*.038*(ui.board.clientWidth/state.preset.width))+"px";
 const {x,y}=stampCoordinates(ui.board.clientWidth,ui.board.clientHeight,ui.stamp.offsetWidth,ui.stamp.offsetHeight);
 ui.stamp.style.left=x+"px";ui.stamp.style.top=y+"px";ui.stamp.style.right="auto";ui.stamp.style.bottom="auto";ui.stamp.style.transform="none";
}
function autoSeasonStyle(){
 if(!state.image){ui.autoStatus.textContent=t("autoNeedsImage");return}
 try{
  const g=geometry(),canvas=document.createElement("canvas");canvas.width=340;canvas.height=500;const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas unavailable");
  ctx.fillStyle="#d8d6dc";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(state.image,g.x*canvas.width/g.w,g.y*canvas.height/g.h,g.dw*canvas.width/g.w,g.dh*canvas.height/g.h);
  ctx.font="700 13px Arial";const label=t("seasonPrefix")+" "+Math.max(0,Math.min(99,Number(ui.seasonNumber.value)||0)),bw=Math.ceil(ctx.measureText(label).width+20),bh=25;
  let best=null;
  for(const value of ["bottom-left","bottom-center","bottom-right","top-left","top-center","top-right"]){
   const old=ui.stampPosition.value;ui.stampPosition.value=value;const point=stampCoordinates(canvas.width,canvas.height,bw,bh);ui.stampPosition.value=old;
   const x=Math.max(0,Math.floor(point.x-3)),y=Math.max(0,Math.floor(point.y-3)),w=Math.min(canvas.width-x,bw+6),h=Math.min(canvas.height-y,bh+6);
   const data=ctx.getImageData(x,y,w,h).data;let count=0,sumL=0,sumL2=0,sumR=0,sumG=0,sumB=0,edges=0,previous=0;
   for(let i=0;i<data.length;i+=12){const r=data[i],green=data[i+1],b=data[i+2],l=.2126*r+.7152*green+.0722*b;count++;sumL+=l;sumL2+=l*l;sumR+=r;sumG+=green;sumB+=b;edges+=Math.abs(l-previous);previous=l}
   const mean=sumL/count,variance=Math.max(0,sumL2/count-mean*mean),score=Math.sqrt(variance)+edges/count*.18+(value.startsWith("top")?16:0);
   if(!best||score<best.score)best={value,score,mean,r:Math.round(sumR/count),g:Math.round(sumG/count),b:Math.round(sumB/count)};
  }
  ui.stampPosition.value=best.value;ui.stampBackground.value="#"+[best.r,best.g,best.b].map((v)=>v.toString(16).padStart(2,"0")).join("");ui.stampColor.value=best.mean>148?"#17141c":"#ffffff";
  ui.autoStatus.textContent=t("autoStatus",{position:t("position_"+best.value.replaceAll("-","_"))});stampPreview();
 }catch{ui.autoStatus.textContent=t("autoFailed")}
}
function checkClass(node,name,symbol){node.classList.remove("neutral","ok","warn","bad");node.classList.add(name);node.querySelector(".check-symbol").textContent=symbol}
function updateChecks(g=geometry()){
 if(state.loading){ui.download.disabled=true;ui.message.textContent=t("loadingImage");ui.message.className="export-message";return;}
 ui.safeCheck.hidden=state.preset.id!=="clearlogo";
 if(!state.image){
  checkClass(ui.safeCheck,"neutral","•");ui.safeCopy.textContent=t("addImageCheck");
  checkClass(ui.resolution,"neutral","•");ui.resolutionText.textContent=t("addImageCheck");checkClass(ui.transparency,"neutral","•");ui.transparencyText.textContent=t("transparencyOptional");checkClass(ui.alignment,"neutral","•");ui.alignmentText.textContent=t("centeredOnCanvas");
  checkClass(ui.limit,"neutral","•");ui.limitText.textContent=t("tvdbLimit");ui.centerStatus.classList.remove("off-center");ui.centerText.textContent=t("centered");ui.upscaleOption.hidden=true;ui.download.disabled=true;ui.message.textContent=t("addImageToExport");ui.message.className="export-message";return;
 }
 const tooSmallCover=g.mode==="cover"&&g.scale>1.0001,tooSmallContain=g.mode==="contain"&&(g.sw<g.w||g.sh<g.h||g.idealScale>1.0001),tooSmall=tooSmallCover||tooSmallContain,transparencyMissing=state.preset.pngOnly&&!state.hasTransparency;
 const b=g.contentBounds,r=outlineRadius(),left=g.x+b.left*g.scale-r,top=g.y+b.top*g.scale-r,right=g.x+b.right*g.scale+r,bottom=g.y+b.bottom*g.scale+r;
 const safe=state.preset.id!=="clearlogo"||(left>=10-.001&&top>=10-.001&&right<=g.w-10+.001&&bottom<=g.h-10+.001);
 checkClass(ui.safeCheck,safe?"ok":"bad",safe?"✓":"!");ui.safeCopy.textContent=safe?t("safeAreaOk",{width:Math.round(right-left),height:Math.round(bottom-top)}):t("safeAreaBad");
 const centered=Math.abs(g.x+(g.contentBounds.left+g.contentBounds.right)*g.scale/2-g.w/2)<.75&&Math.abs(g.y+(g.contentBounds.top+g.contentBounds.bottom)*g.scale/2-g.h/2)<.75;
 ui.upscaleOption.hidden=!tooSmall;
 checkClass(ui.resolution,tooSmall?(ui.allowUpscale.checked?"warn":"bad"):"ok",tooSmall?"!":"✓");ui.resolutionText.textContent=tooSmall?(ui.allowUpscale.checked?t("upscaleWarning"):(tooSmallCover?t("tooSmallCover"):t("tooSmallContain"))):t("sourceDimensions",{width:g.sw,height:g.sh});
 checkClass(ui.transparency,transparencyMissing?"bad":state.preset.pngOnly?"ok":"neutral",transparencyMissing?"!":state.preset.pngOnly?"✓":"•");ui.transparencyText.textContent=transparencyMissing?t("transparencyMissing"):state.preset.pngOnly?t("transparencyOk"):t("transparencyOptional");
 checkClass(ui.alignment,centered?"ok":"warn",centered?"✓":"↗");ui.alignmentText.textContent=centered?t("exactlyCentered"):t("imageMoved");
 ui.centerStatus.classList.toggle("off-center",!centered);ui.centerText.textContent=centered?t("centered"):t("moved");
 const limit=state.file.size<=10*1024*1024;checkClass(ui.limit,limit?"ok":"warn",limit?"✓":"!");
 ui.limitText.textContent=limit?t("under10",{size:bytesLabel(state.file.size)}):t("checkExportSize",{size:bytesLabel(state.file.size)});ui.download.disabled=Boolean(exportJob)||(tooSmall&&!ui.allowUpscale.checked)||transparencyMissing||!safe||!state.hasArtwork;
 if(!state.hasArtwork||!safe){ui.message.textContent=t(!state.hasArtwork?"emptyArtwork":"safeAreaBad");ui.message.className="export-message error"}
 else if(transparencyMissing){ui.message.textContent=t("transparencyMissing");ui.message.className="export-message error";ui.guide.classList.add("error");ui.guideTitle.textContent=t("transparencyMissing")}
 else if(tooSmall&&!ui.allowUpscale.checked){ui.message.textContent=t("upscaleRequired");ui.message.className="export-message warning";ui.guide.classList.add("warning");ui.guideTitle.textContent=t("upscaleRequired")}
 else{ui.message.textContent=tooSmall?t("upscaleWarning"):state.file.size>10*1024*1024?t("sourceFileBig"):t("readyToExport",{format:ui.format.value.toUpperCase()});ui.message.className=tooSmall||state.file.size>10*1024*1024?"export-message warning":"export-message";if(tooSmall)ui.guide.classList.add("warning")}
 if(exportJob?.revision===sourceRevision){ui.message.textContent=t("preparing");ui.message.className="export-message"}
}
function schedulePaint(layout=false){
 needsLayout||=layout;
 if(paintFrame!==null)return;
 paintFrame=requestAnimationFrame(()=>{
  paintFrame=null;paint(false);
 });
}
function paint(layout=true){
 if(paintFrame!==null){cancelAnimationFrame(paintFrame);paintFrame=null}
 layout||=needsLayout;needsLayout=false;
 const g=geometry();
 updatePresetInfo(g);if(layout)sizeBoard();ui.board.setAttribute("aria-label",t("boardAria"));
 ui.contrastPanel.hidden=!state.image||!state.hasTransparency;ui.fit.hidden=state.preset.id!=="clearlogo";ui.fit.disabled=!state.image;ui.outlineWidth.disabled=ui.outline.value==="none";ui.outlineWidthValue.value=ui.outlineWidth.value+" px";ui.board.dataset.background=ui.previewBackground.value;
 if(!state.image){ui.image.hidden=true;ui.empty.hidden=false;ui.safe.hidden=state.preset.id!=="clearlogo";ui.stamp.hidden=true;ui.dragHint.hidden=true;ui.zoom.disabled=true;ui.zoom.max="1";ui.zoom.value="1";ui.zoomValue.value="100%";updateChecks(g);return}
 const unit=ui.board.clientWidth/g.w;ui.image.hidden=false;ui.empty.hidden=true;ui.safe.hidden=state.preset.id!=="clearlogo";ui.dragHint.hidden=false;
 ui.image.style.width="100%";ui.image.style.height="100%";ui.image.style.left="0";ui.image.style.top="0";
 const ratio=Math.min(1,1600/Math.max(g.w,g.h),unit*(window.devicePixelRatio||1)),pw=Math.max(1,Math.round(g.w*ratio)),ph=Math.max(1,Math.round(g.h*ratio));
 const key=JSON.stringify([state.url,state.preset.id,g.w,g.h,pw,ph,g.x,g.y,g.scale,ui.outline.value,ui.outlineWidth.value]);
 if(state.renderKey!==key){
  const ctx=resizeDrawingCanvas(ui.image,pw,ph);
  drawArtwork(ctx,g,pw/g.w,ph/g.h,captureArtwork(),previewLayers);
  state.renderKey=key;
 }
 ui.zoom.min=g.mode==="contain"?".1":"1";ui.zoom.max=String(g.maxZoom);ui.zoom.value=String(state.zoom);ui.zoom.disabled=g.mode!=="contain"&&g.maxZoom<=1.005;ui.zoomValue.value=Math.round(state.zoom*100)+"%";
 if(layout)stampPreview();updateChecks(g);
}
function applyLanguage(){
 document.documentElement.lang=state.language;document.title="Onion's Img Editor — TheTVDB artwork";
 const description=$("meta[name='description']");description.content=state.language==="nl"?"Maak TheTVDB-artwork met precieze uitsneden, kwaliteitscontrole en presets. Je afbeeldingen blijven op je apparaat.":"Prepare TheTVDB artwork with precise crops, quality checks and presets. Your images stay on your device.";
 document.querySelectorAll("[data-i18n]").forEach((node)=>{node.innerHTML=t(node.dataset.i18n)});
 document.querySelectorAll("[data-i18n-aria]").forEach((node)=>node.setAttribute("aria-label",t(node.dataset.i18nAria)));
 document.querySelectorAll("[data-i18n-title]").forEach((node)=>node.title=t(node.dataset.i18nTitle));
 ui.language.setAttribute("aria-label",t("languageLabel"));ui.remove.setAttribute("aria-label",t("removeImage"));ui.stamp.setAttribute("aria-label",t("stampAria"));ui.theme.setAttribute("aria-label",t(document.documentElement.dataset.theme==="dark"?"themeLightLabel":"themeDarkLabel"));ui.fileState.textContent=state.image?t("fileStateLoaded"):t("fileStateEmpty");
}
function setTheme(theme,persist=true){
 const dark=theme==="dark";document.documentElement.dataset.theme=dark?"dark":"light";ui.theme.setAttribute("aria-pressed",String(dark));ui.theme.setAttribute("aria-label",t(dark?"themeLightLabel":"themeDarkLabel"));
 const themeColor=$("meta[name='theme-color']");if(themeColor)themeColor.content=dark?"#191a20":"#faf9fc";
 if(persist)localStorage.setItem("onions-img-editor-theme",dark?"dark":"light");
}
async function loadImage(file){
 if(!file)return;
 sourceRevision++;
 imageLoad?.abort();const request=new AbortController();imageLoad=request;
 const current=()=>imageLoad===request&&!request.signal.aborted;
 state.loading=true;paint();let url;
 try{
  const kind=await identifyImage(file);if(!current())return;
  const jxl=kind==="jxl";
  if(!jxl&&!["image/png","image/jpeg","image/webp","image/avif"].includes(file.type)){
   state.loading=false;paint();ui.message.textContent=t("chooseImageError");ui.message.className="export-message error";return;
  }
  const source=jxl?await decodeJxl(file,request.signal):file;if(!current())return;
  url=URL.createObjectURL(source);const image=new Image();image.src=url;await image.decode();if(!current())return;
  const analysis=await inspectArtwork(image,{opaque:kind==="jpeg",signal:request.signal});if(!current())return;
  if(state.url)URL.revokeObjectURL(state.url);state.url=url;url=null;state.file=file;state.image=image;state.loading=false;
  state.hasTransparency=analysis.hasTransparency;state.hasArtwork=analysis.hasArtwork;state.alphaBounds=analysis.bounds;state.framingBounds=analysis.framingBounds;state.outlineColor=analysis.outlineColor;state.shiftX=0;state.shiftY=0;state.zoom=1;ui.allowUpscale.checked=false;ui.image.setAttribute("aria-label",file.name);ui.fileState.textContent=t("fileStateLoaded");ui.fileName.textContent=file.name;ui.fileSize.textContent=image.naturalWidth+" × "+image.naturalHeight+" px · "+bytesLabel(file.size);ui.fileDetails.hidden=false;ui.drop.hidden=true;paint();if(state.preset.id==="season-poster")autoSeasonStyle();
 }catch{
  if(current()){state.loading=false;paint();ui.message.textContent=t("openImageError");ui.message.className="export-message error";}
 }finally{if(url)URL.revokeObjectURL(url);if(current())imageLoad=null;}
}
function removeImage(){
 sourceRevision++;
 imageLoad?.abort();imageLoad=null;state.loading=false;
 if(state.url)URL.revokeObjectURL(state.url);state.url=null;state.image=null;state.file=null;state.hasTransparency=false;state.hasArtwork=false;state.alphaBounds=null;state.framingBounds=null;state.renderKey=null;ui.image.width=1;ui.image.height=1;
 for(const layer of Object.values(previewLayers))layer.width=0;
 ui.input.value="";ui.fileDetails.hidden=true;ui.drop.hidden=false;ui.fileState.textContent=t("fileStateEmpty");state.shiftX=0;state.shiftY=0;state.zoom=1;paint();
}
function move(dx,dy){if(!state.image)return;state.shiftX+=dx*state.preset.width*.025;state.shiftY+=dy*state.preset.height*.025;constrainPosition();schedulePaint()}
function startDrag(e){if(!state.image)return;state.dragging=true;state.pointerX=e.clientX;state.pointerY=e.clientY;ui.board.classList.add("dragging");ui.board.setPointerCapture(e.pointerId);e.preventDefault()}
function drag(e){if(!state.dragging||!state.image)return;const unit=ui.board.clientWidth/state.preset.width;state.shiftX+=(e.clientX-state.pointerX)/unit;state.shiftY+=(e.clientY-state.pointerY)/unit;state.pointerX=e.clientX;state.pointerY=e.clientY;constrainPosition();schedulePaint()}
function setCustom(){
 const w=Math.round(Number(ui.customW.value)),h=Math.round(Number(ui.customH.value));
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||w>12000||h>12000){ui.message.textContent=t("customSizeError");ui.message.className="export-message error";return}
 if(w*h>40000000){ui.message.textContent=t("customTooLarge");ui.message.className="export-message error";return}
 state.preset={id:"custom",width:w,height:h,shape:w>h?"wide":"poster",mode:"cover",icon:"⌗",preserveResolution:true};state.custom=true;state.shiftX=0;state.shiftY=0;state.zoom=1;ui.allowUpscale.checked=false;ui.seasonPanel.hidden=true;renderPresets();studio.closePresets();updateFormat();paint();
}
function updateFormat(){
 const jpegOption=ui.format.querySelector('option[value="jpeg"]'),requiresPng=Boolean(state.preset.pngOnly);jpegOption.disabled=requiresPng;if(requiresPng&&ui.format.value==="jpeg")ui.format.value="png";
 const jpeg=ui.format.value==="jpeg";ui.jpegOptions.hidden=!jpeg;ui.formatNote.textContent=requiresPng?t("formatPngRequired"):jpeg?t("formatJpeg"):t("formatPng");
 studio.syncFormat(t("downloadLabel",{format:ui.format.value.toUpperCase()}));if(state.image)updateChecks();
}
function captureSeason(){
 if(state.preset.id!=="season-poster"||!ui.seasonToggle.checked)return null;
 const n=Math.max(0,Math.min(99,Number(ui.seasonNumber.value)||0));
 const family=ui.stampStyle.value==="serif"?'Georgia, "Times New Roman", serif':ui.stampStyle.value==="condensed"?'"Arial Narrow", Arial, sans-serif':'Arial, "Segoe UI", sans-serif';
 return {text:t("seasonPrefix")+" "+n,family,placement:stampPlacement(),background:ui.stampBackground.value,color:ui.stampColor.value,transparent:ui.stampTransparent.checked};
}
function drawSeason(ctx,w,h,season){
 if(!season)return;
 const {text,family,placement,background,color,transparent}=season,size=w*.038;
 ctx.save();ctx.font="700 "+size+"px "+family;ctx.textBaseline="middle";
 const px=size*.75,py=size*.44,tw=ctx.measureText(text).width,bw=tw+px*2,bh=size+py*2,{x,y}=stampCoordinates(w,h,bw,bh,placement);
 if(!transparent){const radius=size*.28;ctx.fillStyle=hexRgba(background,.92);ctx.beginPath();ctx.roundRect(x,y,bw,bh,radius);ctx.fill()}
 ctx.fillStyle=color;if(transparent){ctx.shadowColor="rgba(0,0,0,.45)";ctx.shadowBlur=size*.2;ctx.shadowOffsetY=size*.05}ctx.fillText(text,x+px,y+bh/2);ctx.restore();
}
function captureArtwork(){
 return {image:state.image,hasTransparency:state.hasTransparency,clipGutter:state.preset.id==="clearlogo",outline:state.hasTransparency?ui.outline.value:"none",outlineWidth:Number(ui.outlineWidth.value),outlineColor:state.outlineColor};
}
function resizeDrawingCanvas(canvas,width,height){
 const sameSize=canvas.width===width&&canvas.height===height;
 if(canvas.width!==width)canvas.width=width;
 if(canvas.height!==height)canvas.height=height;
 const ctx=canvas.getContext("2d");
 if(sameSize)ctx.clearRect(0,0,width,height);
 return ctx;
}
function drawArtwork(ctx,g,rx=1,ry=rx,artwork=captureArtwork(),layers={}){
 const {image,hasTransparency,clipGutter,outline,outlineWidth,outlineColor}=artwork;
 const target=[g.x*rx,g.y*ry,g.dw*rx,g.dh*ry];
 ctx.save();
 // Opaque draws without a gutter are equivalent straight onto the output.
 // Keep layered rendering for alpha/clip composition and every outline.
 if(!hasTransparency&&!clipGutter&&outline==="none"){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(image,...target);ctx.restore();return;
 }
 // Keep fractional resampling/antialiasing pixels out of ClearLogo's gutter too.
 if(clipGutter){ctx.beginPath();ctx.rect(10*rx,10*ry,(g.w-20)*rx,(g.h-20)*ry);ctx.clip()}
 const layer=layers.artwork??=document.createElement("canvas");
 const source=resizeDrawingCanvas(layer,ctx.canvas.width,ctx.canvas.height);
 source.imageSmoothingEnabled=true;source.imageSmoothingQuality="high";
 source.drawImage(image,...target);
 if(outline!=="none"&&outlineWidth>0){
  const mask=layers.mask??=document.createElement("canvas");
  const edge=resizeDrawingCanvas(mask,layer.width,layer.height);
  const stroke=(radius,color)=>{
   edge.clearRect(0,0,mask.width,mask.height);edge.globalCompositeOperation="source-over";
   // Disk dilation follows alpha contours, including holes; it never draws a file rectangle.
   for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++)if(x*x+y*y<=radius*radius)edge.drawImage(layer,x*rx,y*ry);
   edge.globalCompositeOperation="source-in";edge.fillStyle=color;edge.fillRect(0,0,mask.width,mask.height);ctx.drawImage(mask,0,0);
  };
  if(outline==="dual"){stroke(outlineWidth*2,"#111111");stroke(outlineWidth,"#ffffff")}
  else stroke(outlineWidth,outline==="auto"?(outlineColor==="white"?"#ffffff":"#111111"):outline==="white"?"#ffffff":"#111111");
 }
 ctx.drawImage(layer,0,0);
 ctx.restore();
}
async function exportImage(){
 if(!state.image||state.loading||exportJob)return;
 updateChecks();if(ui.download.disabled)return;

 // A download must keep the clicked file, crop and options even if editing continues.
 const g=geometry(),output=exportDimensions(g),season=captureSeason();
 let artwork=captureArtwork();
 const jpeg=ui.format.value==="jpeg",type=jpeg?"image/jpeg":"image/png";
 const quality=jpeg?Number(ui.jpegQuality.value):undefined,background=ui.jpegBackground.value;
 const base=state.file.name.replace(/\.[^.]+$/,"").replace(/[^a-z0-9_-]+/gi,"-")||"onion-artwork";
 const fileName=base+"-"+output.width+"x"+output.height+"."+(jpeg?"jpg":"png");
 const job={revision:sourceRevision};
 exportJob=job;
 ui.download.setAttribute("aria-busy","true");updateChecks();

 let canvas, blob;
 try{
  canvas=document.createElement("canvas");canvas.width=output.width;canvas.height=output.height;
  const ctx=canvas.getContext("2d",{alpha:!jpeg});
  if(!ctx)throw new Error("Export canvas unavailable");
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  if(jpeg){ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height)}
  drawArtwork(ctx,g,output.multiple,output.multiple,artwork);artwork=null;
  drawSeason(ctx,canvas.width,canvas.height,season);
  blob=await new Promise(resolve=>canvas.toBlob(resolve,type,quality));
  if(!blob)throw new Error("Export encoding failed");
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  try{a.href=url;a.download=fileName;a.click()}
  finally{setTimeout(()=>URL.revokeObjectURL(url),3000)}
 }catch{blob=null}
 finally{
  if(canvas){canvas.width=0;canvas.height=0}
  exportJob=null;ui.download.removeAttribute("aria-busy");updateChecks();
 }
 if(job.revision!==sourceRevision)return;
 if(!blob){ui.message.textContent=t("exportFailed");ui.message.className="export-message error";return}
 const big=blob.size>10*1024*1024;
 ui.message.textContent=big?t("downloadedTooBig",{size:bytesLabel(blob.size)}):t("downloaded",{size:bytesLabel(blob.size),width:output.width,height:output.height});
 ui.message.className=big?"export-message warning":"export-message";
}

ui.input.addEventListener("change",(e)=>loadImage(e.target.files&&e.target.files[0]));ui.remove.addEventListener("click",removeImage);
ui.applyCustom.addEventListener("click",setCustom);
ui.center.addEventListener("click",()=>{state.shiftX=0;state.shiftY=0;paint()});ui.autoStyle.addEventListener("click",autoSeasonStyle);
ui.fit.addEventListener("click",()=>{state.shiftX=0;state.shiftY=0;state.zoom=1;paint()});
ui.previewBackground.addEventListener("change",paint);
ui.outline.addEventListener("change",()=>{constrainPosition();paint()});ui.outlineWidth.addEventListener("input",()=>{constrainPosition();schedulePaint()});
ui.zoom.addEventListener("input",()=>{state.zoom=Number(ui.zoom.value);constrainPosition();schedulePaint()});
ui.board.addEventListener("pointerdown",startDrag);ui.board.addEventListener("pointermove",drag);ui.board.addEventListener("pointerup",()=>{state.dragging=false;ui.board.classList.remove("dragging")});ui.board.addEventListener("pointercancel",()=>{state.dragging=false;ui.board.classList.remove("dragging")});
ui.board.addEventListener("keydown",(e)=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!d[e.key])return;e.preventDefault();move(d[e.key][0],d[e.key][1])});
document.querySelectorAll(".nudge-controls button").forEach((b)=>b.addEventListener("click",()=>move(Number(b.dataset.dx),Number(b.dataset.dy))));
ui.seasonToggle.addEventListener("change",stampPreview);ui.seasonNumber.addEventListener("input",()=>{ui.autoStatus.textContent="";stampPreview()});ui.stampPosition.addEventListener("change",()=>{ui.autoStatus.textContent="";stampPreview()});ui.stampColor.addEventListener("input",stampPreview);ui.stampBackground.addEventListener("input",stampPreview);ui.stampTransparent.addEventListener("change",stampPreview);ui.stampStyle.addEventListener("change",stampPreview);
ui.stamp.addEventListener("pointerdown",(e)=>{if(!state.image)return;e.stopPropagation();e.preventDefault();state.stampDragging=true;state.stampPointerX=e.clientX;state.stampPointerY=e.clientY;ui.stamp.setPointerCapture(e.pointerId)});
ui.stamp.addEventListener("pointermove",(e)=>{if(!state.stampDragging)return;const rect=ui.board.getBoundingClientRect(),point=stampCoordinates(rect.width,rect.height,ui.stamp.offsetWidth,ui.stamp.offsetHeight);state.stampX=(point.x+e.clientX-state.stampPointerX)/rect.width;state.stampY=(point.y+e.clientY-state.stampPointerY)/rect.height;state.stampPointerX=e.clientX;state.stampPointerY=e.clientY;ui.stampPosition.value="custom";ui.autoStatus.textContent="";stampPreview()});
for(const event of ["pointerup","pointercancel"])ui.stamp.addEventListener(event,()=>{state.stampDragging=false});
ui.stamp.addEventListener("keydown",(e)=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!d[e.key])return;e.preventDefault();e.stopPropagation();const point=stampCoordinates(ui.board.clientWidth,ui.board.clientHeight,ui.stamp.offsetWidth,ui.stamp.offsetHeight);state.stampX=(point.x+d[e.key][0]*(e.shiftKey?10:2))/ui.board.clientWidth;state.stampY=(point.y+d[e.key][1]*(e.shiftKey?10:2))/ui.board.clientHeight;ui.stampPosition.value="custom";ui.autoStatus.textContent="";stampPreview()});
ui.allowUpscale.addEventListener("change",()=>{constrainPosition();paint()});
ui.exportResolution.addEventListener("change",paint);
ui.format.addEventListener("change",updateFormat);ui.jpegQuality.addEventListener("input",()=>{ui.jpegQualityValue.value=Math.round(Number(ui.jpegQuality.value)*100)+"%"});ui.download.addEventListener("click",exportImage);
ui.theme.addEventListener("click",()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
ui.language.addEventListener("change",()=>{state.language=ui.language.value==="nl"?"nl":"en";localStorage.setItem("onions-img-editor-language",state.language);applyLanguage();renderPresets();updateFormat();ui.autoStatus.textContent="";paint()});
for(const target of [ui.drop,ui.stage]){
 target.addEventListener("dragover",(e)=>{e.preventDefault();target.classList.add("drag-active")});
 target.addEventListener("dragleave",(e)=>{if(!target.contains(e.relatedTarget))target.classList.remove("drag-active")});
 target.addEventListener("drop",(e)=>{e.preventDefault();target.classList.remove("drag-active");loadImage(e.dataTransfer.files&&e.dataTransfer.files[0])});
}
document.addEventListener("dragover",(e)=>e.preventDefault());document.addEventListener("drop",(e)=>{if(!ui.drop.contains(e.target)&&!ui.stage.contains(e.target))e.preventDefault()});

const savedLanguage=localStorage.getItem("onions-img-editor-language");state.language=savedLanguage==="nl"?"nl":"en";ui.language.value=state.language;
const savedTheme=localStorage.getItem("onions-img-editor-theme");setTheme(savedTheme==="light"?"light":"dark",false);
applyLanguage();renderPresets();updateFormat();paint();window.addEventListener("resize",()=>schedulePaint(true));window.visualViewport?.addEventListener("resize",()=>schedulePaint(true));

// Refit after container changes as well as viewport changes.
new ResizeObserver(()=>schedulePaint(true)).observe(ui.stage);
