// 过场等待CG 按世界观与单/双人区分的轻松可爱番外词库（全员性别/性向中性，安全向 SFW）。
// mode: 'solo' 仅用于单人卖萌/治愈日常；mode: 'pair' 仅用于双人温馨/甜宠互动。
// 严禁在词条中写入任何性别或性向限定词，人物性别与外观完全由角色 DNA 决定。

export const WAIT_CG_SCENES = Object.freeze({
    // 现代：30 条（15 单人 + 15 双人甜宠互动）
    modern: Object.freeze([
        // 单人卖萌（15）
        { id: 'm_s1', mode: 'solo', tags: 'sipping bubble tea with straw, petting a sleepy orange tabby cat on a sunlit cafe table, cozy afternoon' },
        { id: 'm_s2', mode: 'solo', tags: 'dozing off cheek-on-desk beside a cute sketchbook and warm mug, lazy afternoon break, sunlit window' },
        { id: 'm_s3', mode: 'solo', tags: 'hugging a giant fluffy plush bear on a soft sofa with fairy lights and snack bowl, relaxed happy smile' },
        { id: 'm_s4', mode: 'solo', tags: 'eating caramel pudding with a tiny silver spoon by a bright cafe window, cute cream smudge on cheek' },
        { id: 'm_s5', mode: 'solo', tags: 'blowing shimmering soap bubbles on a sunny apartment balcony with potted plants and breeze, playful grin' },
        { id: 'm_s6', mode: 'solo', tags: 'sitting cross-legged on a warm wooden floor flipping through comic books surrounded by snacks and pillows' },
        { id: 'm_s7', mode: 'solo', tags: 'wrapping up like a cozy burrito in a knitted blanket holding a steaming cocoa mug with marshmallows' },
        { id: 'm_s8', mode: 'solo', tags: 'trying to balance a tiny tangerine on top of head with a proud playful wink, sunlit living room' },
        { id: 'm_s9', mode: 'solo', tags: 'wearing big fluffy headphones nodding gently to music while doodling cute cats in a notebook at a cafe' },
        { id: 'm_s10', mode: 'solo', tags: 'holding a warm convenience store paper bag of buns and hot milk tea under glowing evening streetlamps' },
        { id: 'm_s11', mode: 'solo', tags: 'peeking curiously at a claw machine full of cute round plushies in a bright pastel arcade, sparkling eyes' },
        { id: 'm_s12', mode: 'solo', tags: 'eating a tall melting strawberry ice cream cone on a park bench under blooming spring trees, cheerful smile' },
        { id: 'm_s13', mode: 'solo', tags: 'decorating a phone case with tiny colorful stickers and charms at a cozy desk, focused cute pout' },
        { id: 'm_s14', mode: 'solo', tags: 'taking a cute selfie with a curious fluffy puppy resting paws on knee in a sunlit park' },
        { id: 'm_s15', mode: 'solo', tags: 'stretching sleepily with messy hair in soft morning sunlight beside a breakfast tray of toast and jam' },
        // 双人甜甜恋爱互动（15）
        { id: 'm_p1', mode: 'pair', tags: 'huddling close under one clear umbrella on a gentle rainy evening street, sharing warm taiyaki pastry, soft blush, sweet romantic mood' },
        { id: 'm_p2', mode: 'pair', tags: 'walking shoulder to shoulder along a crisp autumn ginkgo avenue holding warm paper cups of roasted chestnut milk, holding hands warmly, gentle fond smiles' },
        { id: 'm_p3', mode: 'pair', tags: 'sharing a pair of wired earphones sitting close by a sunlit cafe window, leaning heads together softly, sweet tender atmosphere' },
        { id: 'm_p4', mode: 'pair', tags: 'feeding each other bite-sized strawberry shortcake with small forks at a cozy dessert cafe, light blush, happy affectionate gaze' },
        { id: 'm_p5', mode: 'pair', tags: 'sitting side by side on a cozy sofa under a shared throw blanket watching movies, one resting head affectionately on shoulder, warm fairy lights' },
        { id: 'm_p6', mode: 'pair', tags: 'sharing a single cup of sweet milk tea with two straws at a pastel cafe table, eye contact, shy fond blush' },
        { id: 'm_p7', mode: 'pair', tags: 'gently wiping a dot of whipped cream off the other cheek with a fingertip at a bakery, surprised cute blush, warm golden sunlight' },
        { id: 'm_p8', mode: 'pair', tags: 'holding hands across a glowing sunset park bench swinging fingers playfully, warm golden hour lens flare, tender smiles' },
        { id: 'm_p9', mode: 'pair', tags: 'standing close together in a bright kitchen baking cookies, playful flour smudge on nose, laughing warmly, cozy home light' },
        { id: 'm_p10', mode: 'pair', tags: 'watching summer evening sparklers together on a quiet balcony, standing shoulder to shoulder, warm golden glow reflecting in eyes' },
        { id: 'm_p11', mode: 'pair', tags: 'leaning close together inside a cute photo booth making matching peace signs and heart gestures, playful affectionate grins' },
        { id: 'm_p12', mode: 'pair', tags: 'sitting together at a night Ferris wheel cabin looking out at twinkling city lights, interlocked fingers, soft romantic blush' },
        { id: 'm_p13', mode: 'pair', tags: 'sharing a warm convenience store oden cup under soft streetlights on a chilly night, blowing steam gently, cozy close distance' },
        { id: 'm_p14', mode: 'pair', tags: 'lying head-to-head on a sunlit picnic blanket in a blooming park sharing earphones and fresh strawberries, relaxed sweet smiles' },
        { id: 'm_p15', mode: 'pair', tags: 'gently tucking a stray lock of hair behind the other ear in soft afternoon window light, quiet affectionate gaze, warm cozy room' },
    ]),

    // 古代：22 条（10 单人 + 12 双人古风甜宠互动）
    ancient: Object.freeze([
        // 单人卖萌（10）
        { id: 'a_s1', mode: 'solo', tags: 'sneaking sweet osmanthus cakes beside a carved wooden tea table, tiny crumbs on cheek, playful guilty grin, sunlit pavilion' },
        { id: 'a_s2', mode: 'solo', tags: 'hugging a painted round silk fan and napping peacefully on a courtyard veranda step under drifting peach blossoms' },
        { id: 'a_s3', mode: 'solo', tags: 'holding a small glowing lotus paper lantern beside a tranquil courtyard pond feeding plump koi fish at twilight' },
        { id: 'a_s4', mode: 'solo', tags: 'petting a curled-up calico cat on a warm courtyard stone bench beside steaming porcelain teacups and bamboo shade' },
        { id: 'a_s5', mode: 'solo', tags: 'roasting sweet potatoes over a small clay brazier surrounded by golden autumn courtyard leaves, happy cozy smile' },
        { id: 'a_s6', mode: 'solo', tags: 'holding a shiny stick of candied hawthorn tanghulu strolling cheerfully through a warm bustling lantern market' },
        { id: 'a_s7', mode: 'solo', tags: 'practicing brush calligraphy at a sunlit wooden desk with a tiny dab of ink playfully smudged on cheek, amused expression' },
        { id: 'a_s8', mode: 'solo', tags: 'resting chin on hands by a carved wooden window sill watching gentle spring rain fall onto courtyard banana leaves' },
        { id: 'a_s9', mode: 'solo', tags: 'folding cute little paper boats beside a clear garden stream under weeping willow branches, soft afternoon breeze' },
        { id: 'a_s10', mode: 'solo', tags: 'tasting freshly brewed sweet plum wine from a tiny porcelain cup under blooming pear tree petals, rosy happy cheeks' },
        // 双人古风甜甜恋爱互动（12）
        { id: 'a_p1', mode: 'pair', tags: 'walking closely side by side under one painted oil-paper umbrella along a stone bridge in gentle spring drizzle, holding hands softly, sweet blush' },
        { id: 'a_p2', mode: 'pair', tags: 'releasing a warm glowing sky lantern together on a peaceful riverfront at lantern festival night, standing close, tender loving gaze' },
        { id: 'a_p3', mode: 'pair', tags: 'gently tucking a fresh peach blossom behind the other ear beneath blooming courtyard trees, shy warm blush, drifting petals' },
        { id: 'a_p4', mode: 'pair', tags: 'sharing a stick of sweet candied hawthorn tanghulu strolling through a glowing night lantern fair, laughing close together' },
        { id: 'a_p5', mode: 'pair', tags: 'sitting side by side on a wooden pavilion bench playing go chess, one playfully stealing a stone while the other smiles fondly' },
        { id: 'a_p6', mode: 'pair', tags: 'tying a lucky red silk ribbon gently around the other wrist under a blooming old wish tree, warm golden light, affectionate eyes' },
        { id: 'a_p7', mode: 'pair', tags: 'sharing a warm plate of osmanthus pastries and fragrant tea by a moonlit courtyard veranda, leaning close, tender sweet smiles' },
        { id: 'a_p8', mode: 'pair', tags: 'playfully untangling tangled paper kite strings together in a breezy willow garden, fingers brushing, cheerful warm blush' },
        { id: 'a_p9', mode: 'pair', tags: 'sitting close in a drifting wooden boat on a lotus pond at sunset, floating small river lanterns together, serene romantic atmosphere' },
        { id: 'a_p10', mode: 'pair', tags: 'holding a small warm brass hand-warmer together on a snowy courtyard corridor watching soft snowflakes drift down, gentle caring smiles' },
        { id: 'a_p11', mode: 'pair', tags: 'sitting together by a warm indoor brazier roasting chestnuts and sharing peeled warm nuts, leaning shoulder to shoulder, cozy glow' },
        { id: 'a_p12', mode: 'pair', tags: 'guiding each other hand gently while painting a small cute rabbit with ink brush on rice paper, standing close, fond smiles' },
    ]),

    // 西幻：20 条（10 单人 + 10 双人互动）
    fantasy: Object.freeze([
        { id: 'f_s1', mode: 'solo', tags: 'napping peacefully while hugging a squishy translucent blue water slime beside a gentle campsite fire' },
        { id: 'f_s2', mode: 'solo', tags: 'sitting at a cozy wooden adventurer guild table while a tiny fluffy owl messenger pecks playfully at hair' },
        { id: 'f_s3', mode: 'solo', tags: 'drinking warm frothy honey milk from a heavy wooden mug near a crackling cozy tavern fireplace' },
        { id: 'f_s4', mode: 'solo', tags: 'feeding fresh sweet berries to a tiny round baby dragon perched happily on a sunny meadow picnic cloth' },
        { id: 'f_s5', mode: 'solo', tags: 'counting shiny golden coins and cute sparkling gems on a rustic inn table with delighted sparkling eyes' },
        { id: 'f_s6', mode: 'solo', tags: 'roasting a giant fluffy marshmallow on a twig over a tiny campfire under twinkling starry night skies' },
        { id: 'f_s7', mode: 'solo', tags: 'dozing off against a mossy ancient tree trunk surrounded by friendly glowing forest fireflies and tiny rabbits' },
        { id: 'f_s8', mode: 'solo', tags: 'baking fresh golden bread rolls in a sunny medieval village bakery with cute flour dust on cheeks' },
        { id: 'f_s9', mode: 'solo', tags: 'browsing colorful glowing potion bottles lined up on a cozy sunlit alchemist market stall, curious smile' },
        { id: 'f_s10', mode: 'solo', tags: 'weaving a bright wildflower crown sitting on a grassy hill overlooking a peaceful storybook castle valley' },
        { id: 'f_p1', mode: 'pair', tags: 'sitting close beside a crackling campfire roasting big fluffy marshmallows on wooden sticks together under starry skies, warm smiles' },
        { id: 'f_p2', mode: 'pair', tags: 'leaning close over a parchment adventure map at a sunny tavern table using cookies and biscuits as route markers, cheerful banter' },
        { id: 'f_p3', mode: 'pair', tags: 'sharing a warm picnic basket in a blooming fantasy meadow while tiny blue slimes bounce cheerfully nearby, relaxed affectionate mood' },
        { id: 'f_p4', mode: 'pair', tags: 'clinking big wooden mugs of sweet honey apple cider together by a cozy glowing inn hearth, happy laughing expressions' },
        { id: 'f_p5', mode: 'pair', tags: 'placing a freshly woven wildflower crown gently on the other head in a sunlit enchanted glade, soft shy blush' },
        { id: 'f_p6', mode: 'pair', tags: 'sitting side by side on a wooden travel wagon sharing warm fresh berries while watching sunset over rolling green hills, leaning close' },
        { id: 'f_p7', mode: 'pair', tags: 'feeding sweet pastries together to a tiny fluffy griffin chick at a peaceful town square fountain, warm joyful smiles' },
        { id: 'f_p8', mode: 'pair', tags: 'strolling hand in hand through a colorful medieval lantern harvest festival holding sweet glazed fruit skewers, festive warm glow' },
        { id: 'f_p9', mode: 'pair', tags: 'leaning shoulder to shoulder on a quiet stone castle balcony watching glowing shooting stars cross the night sky, tender gaze' },
        { id: 'f_p10', mode: 'pair', tags: 'taking a cozy break on a soft mossy log sharing warm stew bowls and crusty bread in a sunlit forest clearing' },
    ]),

    // 魔法：20 条（10 单人 + 10 双人互动）
    magic: Object.freeze([
        { id: 'mg_s1', mode: 'solo', tags: 'brewing a cheerful potion in a small cauldron overflowing with harmless floating rainbow soap bubbles, cozy magic classroom' },
        { id: 'mg_s2', mode: 'solo', tags: 'lounging lazily on a floating miniature broomstick hovering gently between tall enchanted library bookshelves' },
        { id: 'mg_s3', mode: 'solo', tags: 'sharing glowing star-shaped sugar candies with a tiny fluffy winged magical familiar creature, warm candlelight' },
        { id: 'mg_s4', mode: 'solo', tags: 'waving a wooden wand to draw a goofy glowing doodle cat in midair golden sparkles, amused proud expression' },
        { id: 'mg_s5', mode: 'solo', tags: 'reaching playfully for floating teacups and butter cookies hovering gently around a cozy academy study desk' },
        { id: 'mg_s6', mode: 'solo', tags: 'watering sparkling miniature potted flowers in a sunlit glass conservatory with cute smiling magical sprouts' },
        { id: 'mg_s7', mode: 'solo', tags: 'napping peacefully on a stack of oversized leather spellbooks while tiny glowing paper cranes flutter nearby' },
        { id: 'mg_s8', mode: 'solo', tags: 'holding a warm glowing crystal snowglobe showing a tiny floating winter village, enchanted soft wonder' },
        { id: 'mg_s9', mode: 'solo', tags: 'chasing a giggling floating quill pen that draws tiny sparkles across parchment in a sunlit magic dormitory' },
        { id: 'mg_s10', mode: 'solo', tags: 'stirring a mug of self-heating spiced cocoa with a cinnamon stick as tiny glowing star sparkles rise from the cup' },
        { id: 'mg_p1', mode: 'pair', tags: 'brewing a sweet sparkling potion together as cute pastel bubbles float around both faces, playful surprised laughs, warm candlelight' },
        { id: 'mg_p2', mode: 'pair', tags: 'sitting close together on one floating magic carpet drifting gently above starry academy towers, holding hands, dreamy romantic glow' },
        { id: 'mg_p3', mode: 'pair', tags: 'sharing one big thick spellbook at a quiet sunlit library nook, leaning heads close together, soft affectionate smiles' },
        { id: 'mg_p4', mode: 'pair', tags: 'drawing little glowing sparkle hearts and doodle stars in midair with wooden wands together in a cozy courtyard at dusk' },
        { id: 'mg_p5', mode: 'pair', tags: 'sharing a floating tray of warm tea and sugar biscuits inside a cozy common room by a magical crackling fireplace' },
        { id: 'mg_p6', mode: 'pair', tags: 'catching tiny glowing magical snowflakes together on outstretched palms in a snowy academy courtyard, warm enchanted smiles' },
        { id: 'mg_p7', mode: 'pair', tags: 'riding side by side on floating broomsticks high over sunset clouds laughing cheerfully and reaching out to touch fingertips' },
        { id: 'mg_p8', mode: 'pair', tags: 'playing a lighthearted tabletop wizard chess match in a sunlit conservatory, sneaking floating candies to each other' },
        { id: 'mg_p9', mode: 'pair', tags: 'watching glowing floating lantern butterflies rise together in an enchanted nocturnal botanical garden, tender warm blush' },
        { id: 'mg_p10', mode: 'pair', tags: 'making tiny glowing origami owls dance together above a wooden study table, shoulder to shoulder, gentle fond smiles' },
    ]),

    // 科幻：20 条（10 单人 + 10 双人互动）
    scifi: Object.freeze([
        { id: 's_s1', mode: 'solo', tags: 'floating cheerfully in a bright zero-gravity lounge chasing drifting strawberry jelly cubes, starry panoramic viewport' },
        { id: 's_s2', mode: 'solo', tags: 'leaning by a huge starship observation window watching colorful nebula alongside a cute small round helper robot' },
        { id: 's_s3', mode: 'solo', tags: 'wearing glowing cat-ear holographic headphones munching matcha snack bars in front of a cozy pastel console' },
        { id: 's_s4', mode: 'solo', tags: 'picking colorful sparkling soda cans from a futuristic glowing vending machine in a bright clean corridor' },
        { id: 's_s5', mode: 'solo', tags: 'petting a cute sleek white robotic kitten curled up on a warm charging cushion beside a starry window' },
        { id: 's_s6', mode: 'solo', tags: 'napping peacefully inside a plush glowing lounge pod with floating holographic fish swimming gently overhead' },
        { id: 's_s7', mode: 'solo', tags: 'doodling cute pixel stickers onto a translucent floating holographic tablet in a bright space station cafe' },
        { id: 's_s8', mode: 'solo', tags: 'tending to tiny glowing hydroponic strawberry plants inside a sunlit glass orbital garden, cheerful smile' },
        { id: 's_s9', mode: 'solo', tags: 'holding a steaming self-warming space ramen cup watching tiny cargo drones zip peacefully outside the viewport' },
        { id: 's_s10', mode: 'solo', tags: 'playing a cozy retro handheld game sitting on a cushioned window ledge under gentle neon twilight stars' },
        { id: 's_p1', mode: 'pair', tags: 'floating hand in hand inside a sunlit zero-gravity observation lounge chasing glowing floating fruit droplets together, joyful laughs' },
        { id: 's_p2', mode: 'pair', tags: 'building a tiny glowing toy block castle together on a holographic tabletop display in a cozy spaceship lounge, playful smiles' },
        { id: 's_p3', mode: 'pair', tags: 'sitting shoulder to shoulder on a cushioned panoramic viewport bench watching colorful swirling nebulae, sharing warm cocoa mugs' },
        { id: 's_p4', mode: 'pair', tags: 'sharing a glowing holographic music projector floating softly between them in a peaceful dim cabin, leaning heads together' },
        { id: 's_p5', mode: 'pair', tags: 'tasting colorful neon ice cream parfaits together at a bright futuristic skywalk cafe overlooking flying lights, sweet blush' },
        { id: 's_p6', mode: 'pair', tags: 'playing a cooperative arcade rhythm game side by side in a vibrant pastel cyber lounge, laughing warmly' },
        { id: 's_p7', mode: 'pair', tags: 'petting a friendly round hover-bot together in a bright orbital botanical dome full of glowing flowers, cozy smiles' },
        { id: 's_p8', mode: 'pair', tags: 'leaning close over a glowing star map choosing their next vacation planet with cute holographic sticker pins' },
        { id: 's_p9', mode: 'pair', tags: 'sharing one warm soft cabin blanket watching a peaceful planetary sunrise through curved starship glass, gentle fond gaze' },
        { id: 's_p10', mode: 'pair', tags: 'taking a cute holographic selfie together wearing playful AR animal ears on a bright futuristic transit deck' },
    ]),

    // 末日：20 条（10 单人 + 10 双人互动）
    apocalypse: Object.freeze([
        { id: 'ap_s1', mode: 'solo', tags: 'sitting inside a cozy makeshift blanket fort in an old sunlit bookstore sipping warm cocoa under warm string lights' },
        { id: 'ap_s2', mode: 'solo', tags: 'toasting fluffy marshmallows over a tidy tin-can camp stove on a peaceful golden sunset rooftop' },
        { id: 'ap_s3', mode: 'solo', tags: 'sharing dried fish treats with a friendly stray orange kitten beside cheerful colorful chalk doodles on a brick wall' },
        { id: 'ap_s4', mode: 'solo', tags: 'decorating an old portable radio with cute colorful stickers while listening to gentle music in afternoon sunbeams' },
        { id: 'ap_s5', mode: 'solo', tags: 'watering tiny green sprouts in painted tin cans inside a bright peaceful rooftop greenhouse, proud gentle smile' },
        { id: 'ap_s6', mode: 'solo', tags: 'napping peacefully in a sunny hammock strung between flowering rooftop vines with a tiny potted cactus nearby' },
        { id: 'ap_s7', mode: 'solo', tags: 'finding an intact vintage box of fruit hard candies in an overgrown corner shop, delighted sparkling eyes' },
        { id: 'ap_s8', mode: 'solo', tags: 'sketching cute wildflowers into a weathered pocket notebook sitting on an old ivy-covered bus roof in warm sunshine' },
        { id: 'ap_s9', mode: 'solo', tags: 'eating a warm canned peach cup with a wooden spoon sitting by a sunlit safe-house window, cozy relaxed mood' },
        { id: 'ap_s10', mode: 'solo', tags: 'hanging colorful handmade paper wind chimes along a breezy sunlit balcony overlooking green overgrown rooftops' },
        { id: 'ap_p1', mode: 'pair', tags: 'huddled warmly inside a cozy string-lit blanket tent sharing tin mugs of hot cocoa and biscuits, soft affectionate smiles' },
        { id: 'ap_p2', mode: 'pair', tags: 'sitting side by side on a peaceful sunset rooftop ledge sharing one pair of old cassette headphones, warm golden sky' },
        { id: 'ap_p3', mode: 'pair', tags: 'cooking a hearty steaming camp pot together over a cozy portable stove, feeding each other a taste test, happy laughs' },
        { id: 'ap_p4', mode: 'pair', tags: 'painting cheerful colorful murals and cute doodles together on a sunlit safe-house brick wall, playful paint smudges on cheeks' },
        { id: 'ap_p5', mode: 'pair', tags: 'sharing one big warm patched blanket stargazing from a quiet rooftop mattress under a crystal-clear starry sky, holding hands' },
        { id: 'ap_p6', mode: 'pair', tags: 'tending a little sunny rooftop tomato garden together and cheering over a bright red ripe tomato, joyful warm smiles' },
        { id: 'ap_p7', mode: 'pair', tags: 'browsing an overgrown quiet sunlit library together sitting on cushions sharing picture books and snacks' },
        { id: 'ap_p8', mode: 'pair', tags: 'playing a lighthearted board game by warm lantern light on an old wooden crate table with stray cats sleeping nearby' },
        { id: 'ap_p9', mode: 'pair', tags: 'sharing a freshly picked basket of sweet wild berries on an ivy-covered hillside picnic cloth in warm afternoon breeze' },
        { id: 'ap_p10', mode: 'pair', tags: 'sticking cute star-shaped paper stickers onto a shared wooden supply box by warm lamp light, close cozy atmosphere' },
    ]),

    // 大正：20 条（10 单人 + 10 双人互动）
    taisho: Object.freeze([
        { id: 't_s1', mode: 'solo', tags: 'enjoying fluffy strawberry cream pancakes and glowing emerald cream soda in a warm retro stained-glass tea parlor' },
        { id: 't_s2', mode: 'solo', tags: 'strolling cheerfully under a patterned paper umbrella holding a shiny red candied apple at a warm evening lantern fair' },
        { id: 't_s3', mode: 'solo', tags: 'sitting on a sunlit wooden engawa porch petting a sleepy calico cat beside cool glass marble soda bottles' },
        { id: 't_s4', mode: 'solo', tags: 'napping cheek-on-desk over neat fountain-pen manuscript paper beside a warm brass desk lamp and porcelain teacup' },
        { id: 't_s5', mode: 'solo', tags: 'pouring colorful glittering konpeito star candies from a small glass jar onto palm in warm afternoon window light' },
        { id: 't_s6', mode: 'solo', tags: 'listening happily to a vintage brass gramophone playing soft records in a cozy sunlit parlor with lace curtains' },
        { id: 't_s7', mode: 'solo', tags: 'eating a warm crispy melon bread strolling past charming vintage brick bakeries and blooming wisteria trellises' },
        { id: 't_s8', mode: 'solo', tags: 'feeding friendly white pigeons at a sunny retro park fountain holding a paper bag of crumbs, cheerful gentle smile' },
        { id: 't_s9', mode: 'solo', tags: 'admiring delicate hand-painted glass wind chimes fluttering gently under sunny summer eaves, relaxed happy expression' },
        { id: 't_s10', mode: 'solo', tags: 'dipping a tiny brass spoon into a tall retro fruit parfait topped with a bright cherry at a cozy cafe booth' },
        { id: 't_p1', mode: 'pair', tags: 'sharing a tall retro fruit parfait and cream soda across a stained-glass cafe booth, leaning close, sweet shy blush' },
        { id: 't_p2', mode: 'pair', tags: 'strolling hand in hand down a warm gas-lamp retro street at twilight sharing warm roasted sweet potatoes, fond smiles' },
        { id: 't_p3', mode: 'pair', tags: 'sitting shoulder to shoulder on a sunlit wooden engawa veranda sharing chilled watermelon slices under ringing wind chimes' },
        { id: 't_p4', mode: 'pair', tags: 'walking closely under one vintage paper umbrella past blooming hydrangeas in soft spring rain, gentle romantic mood' },
        { id: 't_p5', mode: 'pair', tags: 'scooping playful goldfish together at a glowing warm festival stall laughing happily side by side, warm lantern bokeh' },
        { id: 't_p6', mode: 'pair', tags: 'sitting together inside a cozy wooden vintage tram car looking out at sunset cherry blossoms, leaning head softly on shoulder' },
        { id: 't_p7', mode: 'pair', tags: 'sharing colorful konpeito star candies from a small paper pouch on a sunny park bench under wisteria blossoms' },
        { id: 't_p8', mode: 'pair', tags: 'reading a cozy illustrated magazine together beside a warm retro brass gramophone and steaming tea set, gentle smiles' },
        { id: 't_p9', mode: 'pair', tags: 'sharing warm castella sponge cake slices at a sunlit western-style parlor table, playfully wiping crumbs, affectionate gaze' },
        { id: 't_p10', mode: 'pair', tags: 'watching soft evening fireworks together from a quiet wooden riverside bridge holding hands warmly, glowing reflections' },
    ]),

    // 恐怖（轻松幕后反差向，始终安全治愈）：20 条（10 单人 + 10 双人互动）
    horror: Object.freeze([
        { id: 'h_s1', mode: 'solo', tags: 'wrapped in a fluffy warm blanket under a soft amber bedside lamp sipping warm milk and eating butter cookies' },
        { id: 'h_s2', mode: 'solo', tags: 'playing a friendly board game with a tiny cute smiling plush ghost doll in a bright cozy lounge' },
        { id: 'h_s3', mode: 'solo', tags: 'cuddling a chubby sleepy black cat on a sunlit windowsill with steaming hot cocoa and warm biscuits' },
        { id: 'h_s4', mode: 'solo', tags: 'relaxing backstage in a bright cozy studio green room sipping iced juice on a comfy couch, lighthearted break' },
        { id: 'h_s5', mode: 'solo', tags: 'making silly cute shadow puppets like bunnies and birds with a warm flashlight against a cozy bedroom wall' },
        { id: 'h_s6', mode: 'solo', tags: 'eating a cute ghost-shaped frosted sugar cookie and warm pumpkin latte at a bright sunlit bakery table' },
        { id: 'h_s7', mode: 'solo', tags: 'hugging a glowing warm moon-shaped nightlight pillow dozing happily in a bright cozy pastel room' },
        { id: 'h_s8', mode: 'solo', tags: 'putting tiny cute flower stickers onto a friendly smiling toy skeleton figurine backstage, amused cheerful grin' },
        { id: 'h_s9', mode: 'solo', tags: 'unwrapping a big handful of colorful Halloween fruit candies on a cozy sunlit living room rug, happy smile' },
        { id: 'h_s10', mode: 'solo', tags: 'taking a sunny afternoon coffee break on a folding director chair petting a fluffy white dog, relaxed cheerful mood' },
        { id: 'h_p1', mode: 'pair', tags: 'huddled together under a fluffy blanket fort surrounded by warm fairy lights eating popcorn and laughing over cute plushies' },
        { id: 'h_p2', mode: 'pair', tags: 'relaxing side by side in a bright cozy backstage lounge sharing iced milk tea and snacks during break time, warm smiles' },
        { id: 'h_p3', mode: 'pair', tags: 'decorating cute smiling ghost-shaped cupcakes with colorful icing together in a bright warm kitchen, playful laughter' },
        { id: 'h_p4', mode: 'pair', tags: 'sitting shoulder to shoulder on a cozy couch petting two sleepy black cats under soft golden lamplight, peaceful tender mood' },
        { id: 'h_p5', mode: 'pair', tags: 'playing a cheerful cooperative video game together with snacks and plush pillows in a brightly lit living room' },
        { id: 'h_p6', mode: 'pair', tags: 'sharing warm spiced apple cider mugs sitting by a bright sunny window while cute friendly ghost plushies sit on the shelf' },
        { id: 'h_p7', mode: 'pair', tags: 'taking a funny cheerful backstage selfie together holding cute smiling pumpkin lanterns, warm bright studio lights' },
        { id: 'h_p8', mode: 'pair', tags: 'sharing a big bowl of caramel candies and warm biscuits under a starry nightlight projector in a cozy bedroom, gentle blush' },
        { id: 'h_p9', mode: 'pair', tags: 'playing a lighthearted card game on a warm wooden floor with a tiny smiling plush bat perched between them, laughing warmly' },
        { id: 'h_p10', mode: 'pair', tags: 'walking cheerfully out of a movie theater into warm afternoon sunshine holding hands and sharing a box of sweet popcorn' },
    ]),
});

export function pickWaitCgScene(worldview = 'modern', { castCount = 1, recentIds = [], random = Math.random } = {}) {
    const all = WAIT_CG_SCENES[worldview] || WAIT_CG_SCENES.modern;
    const desiredMode = Number(castCount) >= 2 ? 'pair' : 'solo';
    const byMode = all.filter((item) => item.mode === desiredMode);
    const pool = byMode.length ? byMode : all;
    const recent = new Set(Array.isArray(recentIds) ? recentIds : []);
    const fresh = pool.filter((item) => !recent.has(item.id));
    const list = fresh.length ? fresh : pool;
    return list[Math.floor(random() * list.length)] || pool[0];
}
