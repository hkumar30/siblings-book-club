/*
  The club's reading list, oldest first.
  The last book in the list is the current Book of the Month.
  To add a month, add one entry at the bottom.

  title, author, month: shown on the page.
  hook:   (optional) one line about the book, shown under the title.
  cover:  the front cover. Save the image in the "covers" folder, about
          800 px wide (larger files only slow the page down),
          e.g. "covers/my-book.jpg".
  spine:  the colour of the book's spine and back.
  tone:   (optional) two colours from the cover, used for the background
          glow when a book has no theme.
  credit: (optional) who made the cover art, shown under the book.
  reading: (optional, for the current book) the club's reading plan:
          start and goal ("YYYY-MM-DD"), the book's chapter count, and the
          chapters to stop and talk at. Chapters are the same in every
          edition, so they line everyone up.
  theme:  (optional) a folder in "themes" that draws the top of the page
          in the book's own style, e.g. "dune". Its title() should redraw the
          cover's lettering exactly; the archive uses it too, without the author.
*/
window.BOOK_CLUB = {
  clubName: "Siblings' Book Club",
  readers: ["Shruti", "Shreya", "Harsh"],

  // Where everyone's page is saved (see supabase/setup.sql).
  // Both values are safe to publish: changes still need the club passcode.
  db: { url: "https://lwqrcaqxofazddmaoclp.supabase.co", key: "sb_publishable_uCmJpPtCsFM-Xlukl7SJ4w_ooTOk1mH" },

  books: [
    {
      title: "Dune",
      author: "Frank Herbert",
      month: "December 2026",
      cover: "covers/dune.webp",
      spine: "#9a4a1c",
      tone: ["#1c8a86", "#d26b22"],
      theme: "dune",
      reading: { start: "2026-12-01", goal: "2027-01-15", chapters: 48, talkAt: [11, 22, 37] },
      credit: { text: "Cover art by Matt Griffin", url: "https://mattgriffin.art/dune-deluxe-editions" }
    }
  ]
};
