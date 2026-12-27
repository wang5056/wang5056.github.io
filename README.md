# wang5056.github.io

Jue Wang's personal site. GitHub builds it from the `master` branch: a minute or two after you save a change on GitHub, it is live.
If a change does not show up, the build probably failed; the Actions tab of the repository says on which line.

The site as it was before 27 December 2026 is kept in the branch `old-site-2026-12-27`.

## Where things are

| To change | Edit |
|---|---|
| Papers | `_publications/`, one small file per paper |
| Preprints, papers under review | `_data/manuscripts.yml` |
| Talks | `_talks/`, one small file per talk |
| Awards, service, courses, mentoring, outreach | `_data/awards.yml`, `service.yml`, `teaching.yml`, `mentoring.yml`, `outreach.yml` |
| News on the first page | `_data/news.yml` |
| CV: appointments, education, funding, patents, projects | `_data/cv.yml` |
| Text on the first page (biography, current work, clips) | `_pages/home.md` |
| Your title and place in the first window | `_layouts/home.html` |
| Email address and profile links | `_config.yml` |
| The links under your name | `_data/navigation.yml` |
| Colors, type, spacing | `style.css` |

Everything is listed newest first. The year at the left is printed once for all items that share it.

## Add a paper

Copy any file in `_publications/`, name it after the date and the paper, and change the lines. The list sorts itself by `date`; only the year is shown.

    ---
    title: "Title of the paper"
    authors: "J. Wang, A. Coauthor"
    venue: "Journal"
    details: "12(3), 45–67"
    date: 2027-03-01
    doi: "10.1000/example"
    ---

Two more lines are optional: `pdf: "file name in the files folder"` for open-access papers, and `note: "Equal contribution."`
Then add its BibTeX entry at the top of `files/JueWang_publications.bib`. If it was in `_data/manuscripts.yml`, delete it there.

## Add a talk

Copy any file in `_talks/`. `type` is `invited` or `conference`. Add `slides: "file.pdf"` if the slides are in the `files` folder. The page shows the date.

## Add an award, a course, a student, service or outreach

Open the file in `_data/`, copy three lines and put them at the top:

    - year: "2027"
      title: "Name of the award"
      note: "One short sentence, or nothing between the quotation marks."

Keep the spaces at the start of the lines and the quotation marks.

## Add a news item

Open `_data/news.yml`, copy two lines, put them at the top, and delete the oldest item so that six to eight remain.

    - date: "Mar 2027"
      text: "What happened, in one sentence. [A link](https://example.org)"

## Change the picture

On the first page the cube can be turned with the mouse, a finger or the arrow keys (`assets/cube3d.js` and `cube.bin`); on slow machines the still picture stays.
If you put another picture there, delete the line with `cube3d.js` in `_layouts/home.html`.

The picture is `assets/img/cube-1500.jpg`, with three sizes for modern browsers beside it (`cube-900.webp`, `cube-1500.webp`, `cube-2200.webp`).
It should be about square, on a white ground.

- Quick way: save your picture as `assets/img/cube-1500.jpg`, and in `_includes/cube.html` delete the part from `<source` to the first `>`.
- Better: make all four files, with the same names.

Then change the description of the picture (`alt`) in `_layouts/home.html` and the credit line in `_includes/footer.html`.
The small icons (`icon-48.png`, `icon-180.png`) and the image shown when somebody shares a link (`share.jpg`) are in the same folder.

## Change a clip

Clips are in `assets/video/`: `name.mp4` and its still, `name.jpg`, 16:9. The first page shows them with one line each in `_pages/home.md`.
Keep them under about 3 MB, and give the speed in the caption.

## Preview on your own computer

With Ruby installed: `bundle install`, then `bundle exec jekyll serve`, then open http://localhost:4000.

## Good to know

- The old addresses in `_pages/` under `redirect_from` keep links from elsewhere working. Leave them.
- `assets/videos/` and some files in `files/` are no longer linked from the site. They are kept because other pages may link to them.
- The typeface is Libre Franklin (Open Font License, see `assets/fonts/OFL.txt`), the same as on the lab site.
