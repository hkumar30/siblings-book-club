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
  theme:  (optional) a folder in "themes" that draws the top of the page
          in the book's own style, e.g. "dune". Its title() should redraw the
          cover's lettering exactly; the archive uses it too, without the author.
*/
window.BOOK_CLUB = {
  clubName: "Siblings' Book Club",

  books: [
    {
      title: "Dune",
      author: "Frank Herbert",
      month: "December 2026",
      cover: "covers/dune.webp",
      spine: "#9a4a1c",
      tone: ["#1c8a86", "#d26b22"],
      theme: "dune",
      credit: { text: "Cover art by Matt Griffin", url: "https://mattgriffin.art/dune-deluxe-editions" }
    }
  ]
};
