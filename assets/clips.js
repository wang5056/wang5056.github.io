// Clips show a still until asked. A click on the film, or on the word in its caption, starts and stops it; one plays at a time.
(function () {
  var clips = [].slice.call(document.querySelectorAll('.clip video'));
  clips.forEach(function (v) {
    var b = document.createElement('button');
    function say(word) { b.textContent = word; b.setAttribute('aria-label', word + ': ' + v.getAttribute('aria-label')); }
    function flip() {
      if (!v.paused) { v.pause(); return; }
      clips.forEach(function (o) { if (o !== v) o.pause(); });
      v.play();
    }
    b.type = 'button';
    say('Play');
    v.controls = false;
    v.parentNode.querySelector('figcaption').append('\u2002', b);
    b.addEventListener('click', flip);
    v.addEventListener('click', flip);
    v.addEventListener('play', function () { say('Pause'); });
    v.addEventListener('pause', function () { say('Play'); });
  });
})();
