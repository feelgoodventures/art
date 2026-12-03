import Link from "next/link";
import type { Post } from "./posts";

// Journal posts added 2026-12-03: general art and home guides, not tied to any one marketplace.
export const newerPosts: Post[] = [
  {
    slug: "buying-your-first-original-painting",
    title: "Buying Your First Original Painting: A Beginner's Guide",
    description:
      "Where to find original art, how to judge quality and price, and the questions to ask before you buy your first painting.",
    date: "2026-12-03",
    readMinutes: 6,
    tones: ["#6b8f71", "#eef0e6", "#c9775b"],
    featureStyle: "botanical-wall-art",
    body: (
      <>
        <p>
          Owning an original painting feels different from owning a print. There is only one, someone made it by hand,
          and the texture of the paint changes as the light moves across it during the day. If you have never bought
          one before, the process can feel intimidating. It does not need to be.
        </p>
        <h2>Where to look</h2>
        <ul>
          <li>
            <strong>Online marketplaces and art platforms:</strong> the widest range of styles and prices, with
            reviews and clear photos.
          </li>
          <li>
            <strong>Local galleries:</strong> a chance to see work in person and ask questions about the artist.
          </li>
          <li>
            <strong>Art fairs and open studios:</strong> often the best value, and you meet the person who made it.
          </li>
          <li>
            <strong>Artists directly:</strong> many painters sell through their own websites and social accounts, and
            some take commissions.
          </li>
        </ul>
        <h2>Set a budget first</h2>
        <p>
          Small original paintings from emerging artists often start under $100. Larger canvases from established
          painters can run into the thousands. Decide on a comfortable range before you start, then remember to leave
          room for framing and shipping, which can add 20 to 40 percent.
        </p>
        <h2>How to judge a piece from photos</h2>
        <p>
          Look for several photos: the full piece, a close-up of the brushwork, the edges and the back. A photo of the
          painting on a wall, next to furniture, is the best way to understand its real size. If a listing only shows
          one flat image, ask the seller for more.
        </p>
        <h2>Questions worth asking</h2>
        <ul>
          <li>What is it painted with, and on what (canvas, panel, paper)?</li>
          <li>Is it varnished or sealed?</li>
          <li>Does it arrive framed, or ready to hang?</li>
          <li>Is it signed, and does it come with a certificate of authenticity?</li>
          <li>What is the return policy if it does not suit your space?</li>
        </ul>
        <div className="callout">
          The best rule for a first purchase: buy something you keep coming back to. If you are still thinking about a
          painting a week later, that is your answer.
        </div>
        <p>
          Not sure what size to look for? Our guide to{" "}
          <Link href="/journal/what-size-art-for-your-wall">choosing the right size art</Link> will help you measure
          before you shop.
        </p>
      </>
    ),
  },
  {
    slug: "how-to-light-wall-art",
    title: "How to Light Wall Art So It Glows",
    description:
      "Picture lights, spotlights, lamps and bulb choices: simple ways to light paintings at home without a gallery budget.",
    date: "2026-12-03",
    readMinutes: 5,
    tones: ["#3f4a4a", "#efe4d6", "#d4a373"],
    featureStyle: "abstract-wall-art",
    body: (
      <>
        <p>
          A painting you love can disappear into a dim corner after sunset. Good lighting brings out color and texture,
          and turns a piece of art into the focal point of a room. You do not need an electrician to get it right.
        </p>
        <h2>Choose the right bulb</h2>
        <p>
          Look for LED bulbs with a high color rendering index (CRI 90 or above), which show colors more truthfully. A
          warm white of around 2700K to 3000K flatters most paintings and feels cozy at night. LEDs also give off very
          little heat or UV light, which is gentler on the paint.
        </p>
        <h2>Four easy ways to light a painting</h2>
        <ul>
          <li>
            <strong>Picture lights:</strong> a slim light mounted above the frame. Battery-powered, plug-in and
            rechargeable versions mean no wiring.
          </li>
          <li>
            <strong>Adjustable ceiling spots:</strong> if you already have track or recessed lights, angle one at the
            art.
          </li>
          <li>
            <strong>Table and floor lamps:</strong> a lamp on a console beneath a painting creates a soft wash of light
            up the wall.
          </li>
          <li>
            <strong>Plug-in wall sconces:</strong> a pair either side of a large piece looks elegant above a sofa or
            bed.
          </li>
        </ul>
        <h2>Get the angle right</h2>
        <p>
          Aim light at the painting from about 30 degrees, measured from the wall. Too steep and the frame casts a
          shadow across the top. Too shallow and you get glare, especially on glossy or glazed work.
        </p>
        <div className="callout">
          Keep original paintings out of strong direct sunlight. Over months and years, sunlight can fade pigments,
          even when the room does not feel especially bright.
        </div>
        <p>
          Bold, textured work looks especially good under a picture light. Browse our{" "}
          <Link href="/art/abstract-wall-art">abstract paintings</Link> for pieces with plenty of surface to catch the
          light.
        </p>
      </>
    ),
  },
  {
    slug: "choosing-art-colors-for-your-room",
    title: "How to Choose Art Colors That Work With Your Room",
    description:
      "Match, contrast or go neutral: a simple approach to picking wall art colors that make a room feel finished.",
    date: "2026-12-03",
    readMinutes: 5,
    tones: ["#6d98ab", "#f3efe8", "#c9775b"],
    featureStyle: "coastal-wall-art",
    body: (
      <>
        <p>
          Color is usually what makes a painting feel like it belongs in a room, or like it wandered in from somewhere
          else. There are three reliable ways to choose, and each one creates a different mood.
        </p>
        <h2>1. Echo what is already there</h2>
        <p>
          Pick two or three colors already in the room, perhaps from a rug, cushions, a wood tone or a plant, and look
          for art that repeats them. This is the safest approach and makes a space feel calm and pulled together.
        </p>
        <h2>2. Add a deliberate contrast</h2>
        <p>
          In a room of neutrals, one painting in a strong color becomes an instant focal point. Complementary colors,
          like blue against warm wood or terracotta against sage green, feel lively without clashing.
        </p>
        <h2>3. Stay tonal</h2>
        <p>
          Art in shades of the wall color, such as a cream painting on a warm white wall, feels soft and sophisticated.
          Texture and brushwork do the work that color would otherwise do.
        </p>
        <h2>Think about mood</h2>
        <ul>
          <li>
            <strong>Blues and greens:</strong> restful, great for bedrooms and bathrooms.
          </li>
          <li>
            <strong>Warm reds, oranges and yellows:</strong> energizing, good for living and dining rooms.
          </li>
          <li>
            <strong>Black, white and gray:</strong> crisp and modern, at home in offices and hallways.
          </li>
        </ul>
        <div className="callout">
          Trick: take a photo of your room, then hold your phone up to the painting you are considering. Seeing the two
          side by side shows quickly whether the colors work together.
        </div>
        <p>
          Looking for something soft and airy? Our <Link href="/art/coastal-wall-art">coastal collection</Link> is full
          of calming blues and sandy neutrals.
        </p>
      </>
    ),
  },
  {
    slug: "caring-for-original-paintings",
    title: "How to Care for an Original Painting",
    description:
      "Dusting, hanging, humidity and sunlight: the simple habits that keep original art looking its best for decades.",
    date: "2026-12-03",
    readMinutes: 4,
    tones: ["#7f5539", "#efe4d6", "#6b705c"],
    featureStyle: "vintage-wall-art",
    body: (
      <>
        <p>
          An original painting can easily outlive the person who bought it. A few simple habits keep it looking fresh,
          and most of them take no effort at all once the piece is on the wall.
        </p>
        <h2>Choose the right spot</h2>
        <ul>
          <li>Avoid strong direct sunlight, which fades pigments over time.</li>
          <li>Keep it away from radiators, fireplaces, heating vents and air conditioning units.</li>
          <li>
            Skip steamy bathrooms and kitchens for valuable pieces. Paintings prefer steady humidity of roughly 40 to
            55 percent.
          </li>
        </ul>
        <h2>Dust gently</h2>
        <p>
          Every month or two, brush the surface lightly with a soft, dry, clean brush, such as a wide makeup brush or a
          soft paintbrush. Never use water, glass cleaner or a damp cloth on the paint itself. Works on paper behind
          glass can have the glass wiped as usual, sprayed onto the cloth, never onto the frame.
        </p>
        <h2>Hang it securely</h2>
        <p>
          Use two hooks for anything wider than about 24 inches. This keeps the piece level and spreads the weight.
          Check the hanging wire once a year, especially on heavier canvases.
        </p>
        <h2>Handle with care</h2>
        <p>
          When moving a painting, hold it by the sides of the frame or stretcher with clean, dry hands. Avoid pressing
          on the back of the canvas, which can leave a dent that shows on the front.
        </p>
        <div className="callout">
          If a painting gets damaged, from a tear, flaking paint or water, resist the urge to fix it yourself. A
          professional conservator can usually repair it far better than a home remedy.
        </div>
        <p>
          Vintage and antique pieces need the same gentle care. Explore our{" "}
          <Link href="/art/vintage-wall-art">vintage collection</Link> for paintings with history.
        </p>
      </>
    ),
  },
  {
    slug: "mixing-art-styles",
    title: "How to Mix Art Styles in One Room",
    description:
      "Abstract next to landscape, vintage next to modern: how to combine different styles of art so they feel intentional.",
    date: "2026-12-03",
    readMinutes: 4,
    tones: ["#9c6644", "#f1e3d3", "#3f4a4a"],
    featureStyle: "boho-wall-art",
    body: (
      <>
        <p>
          The most interesting homes rarely stick to one style. A vintage landscape beside a bold abstract can look
          wonderful, as long as something connects them. Here is how to mix with confidence.
        </p>
        <h2>Find one common thread</h2>
        <p>
          Pieces in different styles still need something in common. That might be a shared color, similar frames, the
          same mood, or a matching scale. One shared element is usually enough.
        </p>
        <h2>Let one piece lead</h2>
        <p>
          In a group, choose the largest or boldest painting as the anchor and let the others support it. When every
          piece competes for attention, the wall feels busy.
        </p>
        <h2>Balance old and new</h2>
        <p>
          Vintage and contemporary art bring out the best in each other. Hang an old oil portrait in a modern room, or
          a crisp minimalist piece in a traditional one, and both look fresher.
        </p>
        <h2>Vary the frames on purpose</h2>
        <p>
          Mixed frames can unify mixed art if you limit yourself to two or three finishes, such as black, natural wood
          and brass. Matching every frame works too, and is the quickest way to tie very different pieces together.
        </p>
        <div className="callout">
          Before committing, lay all the pieces on the floor together and take a photo from above. Anything that looks
          out of place in the photo will look out of place on the wall.
        </div>
        <p>
          Ready to try it? Pair something from our <Link href="/art/boho-wall-art">boho</Link> collection with a piece
          from <Link href="/art/minimalist-wall-art">minimalist</Link>, and see how the warmth and calm play off each
          other.
        </p>
      </>
    ),
  },
  {
    slug: "wall-art-for-small-spaces",
    title: "Wall Art Ideas for Small Spaces",
    description:
      "How to choose and hang art in small apartments, narrow hallways and tiny rooms so they feel bigger, not busier.",
    date: "2026-12-03",
    readMinutes: 4,
    tones: ["#a3b18a", "#f4f1ea", "#588157"],
    featureStyle: "minimalist-wall-art",
    body: (
      <>
        <p>
          A small room does not need small art. The right pieces can make a compact space feel larger, brighter and
          more personal. The wrong ones make it feel crowded. These ideas help you get it right.
        </p>
        <h2>Go bigger than you think</h2>
        <p>
          One large painting often makes a small room feel more spacious than several little ones, because the eye
          rests on a single point. A tall, vertical piece also draws the eye up and makes ceilings feel higher.
        </p>
        <h2>Use the awkward spots</h2>
        <ul>
          <li>The narrow wall beside a window or door is perfect for a slim vertical painting.</li>
          <li>Above a light switch, a small piece turns a dead corner into a moment.</li>
          <li>In a hallway, a row of same-size paintings at eye level creates rhythm.</li>
        </ul>
        <h2>Choose light and airy colors</h2>
        <p>
          Paintings with plenty of white or pale space, soft neutrals and gentle color reflect light and keep a room
          feeling open. Save dark, dramatic pieces for one feature wall.
        </p>
        <h2>Layer instead of crowding</h2>
        <p>
          A narrow picture ledge lets you lean two or three pieces and swap them seasonally, without filling the wall
          with holes. It is a great option for renters, too.
        </p>
        <div className="callout">
          Mirrors and art work well together in a small room. Hang a mirror opposite a favorite painting and you get to
          see it twice.
        </div>
        <p>
          Our <Link href="/art/minimalist-wall-art">minimalist collection</Link> is full of calm pieces that suit small
          spaces, and our guide to <Link href="/journal/hang-art-without-nails">hanging art without nails</Link> helps
          if you rent.
        </p>
      </>
    ),
  },
  {
    slug: "oil-acrylic-or-watercolor",
    title: "Oil, Acrylic or Watercolor? A Simple Guide to Painting Mediums",
    description:
      "How to tell oil, acrylic and watercolor paintings apart, and what each one means for look, care and framing.",
    date: "2026-12-03",
    readMinutes: 5,
    tones: ["#c9775b", "#f3e9dc", "#6d98ab"],
    featureStyle: "coastal-wall-art",
    body: (
      <>
        <p>
          Listings for original paintings usually name the medium, but what does it actually mean for you? The paint a
          piece is made with affects how it looks, how it should be framed and how to care for it.
        </p>
        <h2>Oil</h2>
        <p>
          Oil paint is rich, slow-drying and luminous, with deep color and often visible, sculptural brushwork. It is
          the traditional choice for landscapes and portraits. Oil paintings are usually on canvas or panel, are often
          varnished, and do not need glass, so you see the texture up close.
        </p>
        <h2>Acrylic</h2>
        <p>
          Acrylic dries quickly and can look like oil or like watercolor, depending on how it is used. It is popular for
          bold, modern and abstract work. Acrylic paintings are durable, lighter and usually more affordable than oils,
          which makes them a great first purchase.
        </p>
        <h2>Watercolor and gouache</h2>
        <p>
          Watercolor is transparent and delicate, perfect for botanicals, coastal scenes and loose, airy pieces.
          Gouache is its opaque, velvety cousin. Both are painted on paper, so they need a frame with glass and a mat
          to protect them, and they should be kept away from sunlight and damp.
        </p>
        <h2>Mixed media</h2>
        <p>
          Mixed media combines materials, such as paint with ink, collage, pastel or texture paste. It often has the
          most interesting surface of all. Ask the artist how it should be cared for.
        </p>
        <div className="callout">
          Quick guide: want texture you can see from across the room? Look for oil or acrylic. Want something soft and
          light for a bedroom or bathroom wall? Look for watercolor, framed under glass.
        </div>
        <p>
          You will find all three in our <Link href="/art/coastal-wall-art">coastal</Link> and{" "}
          <Link href="/art/botanical-wall-art">botanical</Link> collections.
        </p>
      </>
    ),
  },
];
