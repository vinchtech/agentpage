# Any language
<!-- Follow the Agent Page Standard without our package, in Go, Python, PHP, Ruby or anything else. -->

The standard is text and JSON. It needs no library, language or AI model. Our package is one way to follow it, for JavaScript and TypeScript.

## What you build

1. **A guide.** A page of text with every rule you check. Agents read it before they write.
2. **A check.** It takes HTML and CSS, and gives back a list of problems, or a clean page.
3. **Five operations.** Guide, get, preview, publish, remove. As MCP tools, or as an API with documentation.
4. **The marks.** One tag in each page, and one JSON file.

## The check is the hard part

Three things that go wrong most:

- **Don’t clean, refuse.** A cleaned page goes live with a hole in it, and nobody knows. Say what is wrong and store nothing. [H4](/standard/0.1/H4)
- **Read it like a browser does.** Use a real HTML5 parser and a real CSS parser, and write new HTML from what they give you. Searching for bad words in the text will be fooled. [H9](/standard/0.1/H9)
- **Allow, don’t block.** Keep a list of what is fine. New tricks appear every year, and they are not on a list of bad things. [H9](/standard/0.1/H9)

## The check of the drawn page

Some rules are about what people see: contrast, parts under other parts. A real browser on your server can look at that. The standard recommends it for protected parts, and doesn’t demand it.

## Start with these

<!-- .grid .pad .min-240 -->
- **[Test pages](/standard/0.1/tests)** 62 pages to accept or refuse, as one JSON file.
- **[Schemas](/standard/0.1/schemas)** For the answers of your tools and the file for your site.
- **[The host](/standard/0.1/host)** Everything your site must do, one rule at a time.

## Tell us about it

Version 1.0 needs two implementations that were made apart from each other. If you build one, [say so on GitHub](https://github.com/vinchtech/agentpage/issues).
