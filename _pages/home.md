---
layout: home
permalink: /
redirect_from:
  - /about/
  - /about.html
---

<!-- The first window (name, links, picture) is in _layouts/home.html. The text starts here. -->

<section class="about" markdown="1">
<figure class="portrait"><picture><source srcset="/assets/img/jue-wang.webp" type="image/webp"><img src="/assets/img/jue-wang.jpg" width="776" height="970" loading="lazy" alt="Jue Wang, smiling, on a lake with mountains behind him"></picture><figcaption>Jue Wang (he/him)</figcaption></figure>
<div markdown="1">

I build soft robots that change shape, and the controllers that run them.
{: .lead}

I am an assistant professor in the Department of Mechanical and Aerospace Engineering at the University of Tennessee, Knoxville, and a member of its Foundational AI Cluster. Before that I was a postdoc with Rebecca Kramer-Bottiglio, first at Yale and from mid-2026 at Princeton. My PhD is from Purdue, with Alex Chortos, my master's from Shanghai Jiao Tong University and my bachelor's from Dalian University of Technology.

My earlier work was on surfaces that take a requested shape ([*Science Advances*, 2023](https://doi.org/10.1126/sciadv.adg8019)), ways to compare devices that change shape ([*Nature Reviews Materials*, 2024](https://doi.org/10.1038/s41578-024-00714-w)) and devices that stretch living cells ([*IEEE Transactions on Biomedical Engineering*, 2024](https://doi.org/10.1109/tbme.2023.3319013)).

I am hiring PhD students and postdocs for my lab, the [SPiDER Lab](https://wang5056.github.io/jues-lab/): Soft, Physics-informed, Deployable, Embodied Robots. The PhD positions are fully funded and start in 2027. Master's students and undergraduates are welcome to get in touch too. The [lab site](https://wang5056.github.io/jues-lab/#join) says what to send.

</div>
</section>

<section markdown="1">
<h2>What I work on</h2>
<div markdown="1">

I want bio-inspired soft robots to do more than the animals they are modeled on, by adding engineering that no animal has. My method is body–brain co-intelligence. Most robots have a body of fixed shape, so all the adapting is left to the controller. I design the two together: a body that can bend, stiffen and sense, and a controller trained around what that body can do.

The latest example, from my time as a postdoc, is LUART, a robot that inflates its limbs into stiff legs to walk and deflates them into flat flippers to swim. Simulators made for rigid robots cannot model soft limbs directly. We imitated the softness by varying the effective length and center of mass of rigid limbs, trained the walking gaits in that simulation, and ran them on the robot. This was work with [Rebecca Kramer-Bottiglio's group](https://www.eng.yale.edu/faboratory/) at Yale and Princeton. There is a [preprint on arXiv](https://doi.org/10.48550/arXiv.2512.07114).

</div>
<div class="clips">
{% include clip.html name="land" shows="The simulated robot and the real one walk side by side. Then the robot walks and crawls on mud and gravel, crosses grass, crawls under a branch and stands up on a road" caption="LUART on land: in simulation and on the robot, then on mud, gravel and outdoors. 2 to 4× speed." %}
{% include clip.html name="swim" shows="The robot swims under the surface of a deep tank, past a sunken aircraft, and dives to a small ball" caption="LUART in water: a deep tank, then a dive to a target. The swimming gaits are designed by hand, not learned. 3 to 5× speed." %}
{% include clip.html name="parms" shows="A black sheet with white stripes, on a white stand, bends from one shape into another" caption="PARMS, a sheet of ionic actuators, going from one target surface to the next. 8× speed. PhD work with Michael Sotzing, Mina Lee and Alex Chortos, Purdue." %}
</div>
</section>

<section markdown="1">
<h2>News</h2>
<div>
{% comment %} News items are in _data/news.yml. {% endcomment %}
<dl class="years news">
{% for item in site.data.news %}
  <dt>{{ item.date }}</dt>
  <dd>{{ item.text | markdownify | remove: "<p>" | remove: "</p>" | strip }}</dd>
{% endfor %}
</dl>
</div>
</section>

<section markdown="1">
<h2>How to reach me</h2>
<div markdown="1">

[{{ site.email }}](mailto:{{ site.email }})
{: .email}

Knoxville, Tennessee

{% for p in site.profiles %}[{{ p.name }}]({{ p.url }}) {% endfor %}
{: .links}

</div>
</section>
