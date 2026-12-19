// Autopilot for snake.html, injected by SnakePageSteps through executeScript.
//
// How it plays
//  * It steers with arrow-key presses, like a player.
//  * It heads for the apple by the shortest safe way, reading where the apple is from the board
//    (the canvas), and otherwise follows a Hamiltonian cycle: a fixed route that visits every cell
//    of the 20x20 board once and returns to its start. Keeping the snake's body in the order of
//    that route is what makes a full board reachable: a shortcut is only taken when it lands in
//    the free stretch of the route ahead of the head, so the snake can never trap itself. Once
//    the snake covers half the board it stops taking shortcuts and only follows the route.
//
// Timing
//  * The game keeps its state inside a closure and times its moves with the global
//    performance.now() and requestAnimationFrame(). The autopilot replaces both with a clock it
//    runs itself, in step with real time (times `speed`). Because it knows the game's speed
//    formula, it knows the exact moment of the next move and presses the key just before it,
//    while the game still draws every frame in between, so it looks like normal play.
(function () {
  var COLS = 20;
  var ROWS = 20;
  var CELLS = COLS * ROWS;
  // Mirrors the speed formula in snake.html: one move takes tickMs of game time.
  var START_TICK_MS = 140;
  var MIN_TICK_MS = 72;
  var SHORTCUT_MARGIN = 3;
  var KEYS = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
  var STEPS = [
    { dir: "up", x: 0, y: -1 },
    { dir: "down", x: 0, y: 1 },
    { dir: "left", x: -1, y: 0 },
    { dir: "right", x: 1, y: 0 }
  ];

  // The route: column 0 leads back up; rows are swept in columns 1-19, even rows to the right and
  // odd rows to the left. The snake starts at (6,10)-(8,10) heading right, which is on it.
  function nextOnCycle(x, y) {
    if (x === 0) return y > 0 ? { x: 0, y: y - 1 } : { x: 1, y: 0 };
    if (y % 2 === 0) return x < COLS - 1 ? { x: x + 1, y: y } : { x: x, y: y + 1 };
    if (x > 1) return { x: x - 1, y: y };
    return y < ROWS - 1 ? { x: 1, y: y + 1 } : { x: 0, y: y };
  }

  var order = new Array(CELLS);
  (function () {
    var cell = { x: 0, y: 0 };
    for (var i = 0; i < CELLS; i += 1) {
      order[cell.y * COLS + cell.x] = i;
      cell = nextOnCycle(cell.x, cell.y);
    }
  })();

  // How many steps along the route it is from a to b.
  function ahead(a, b) {
    return (order[b.y * COLS + b.x] - order[a.y * COLS + a.x] + CELLS) % CELLS;
  }

  function text(id) {
    return document.getElementById(id).textContent.trim();
  }

  var realNow = performance.now.bind(performance);
  var realFrame = window.requestAnimationFrame.bind(window);

  var bot = {
    speed: 1,
    clock: 0,
    frames: [],
    lastTick: 0,
    nextMoveAt: 0,
    lastReal: 0,
    body: [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }],
    direction: "right",
    food: null,
    moves: 0,
    shortcuts: 0,
    paused: false,
    error: null,

    install: function () {
      performance.now = function () { return bot.clock; };
      window.requestAnimationFrame = function (callback) {
        bot.frames.push(callback);
        return bot.frames.length;
      };
      window.cancelAnimationFrame = function () {};
    },

    // Called right after the Start button: the game has just set its lastTick to our clock.
    start: function (speed) {
      bot.speed = speed > 0 ? speed : 1;
      bot.lastTick = bot.clock;
      bot.nextMoveAt = bot.lastTick + bot.tickMs();
      bot.lastReal = realNow();
      bot.findFood();
      realFrame(bot.frame);
    },

    status: function () {
      return {
        moves: bot.moves,
        score: bot.score(),
        length: bot.body.length,
        shortcuts: bot.shortcuts,
        over: bot.over(),
        error: bot.error
      };
    },

    over: function () {
      return !document.getElementById("over-overlay").hidden;
    },

    score: function () {
      return parseInt(text("score"), 10) || 0;
    },

    tickMs: function () {
      return Math.max(MIN_TICK_MS, START_TICK_MS - Math.floor(bot.score() / 20) * 6);
    },

    runGameFrames: function () {
      var frames = bot.frames;
      bot.frames = [];
      frames.forEach(function (frame) { frame(bot.clock); });
    },

    frame: function () {
      try {
        bot.advance();
      } catch (error) {
        bot.error = String(error && error.stack || error);
        return;
      }
      if (!bot.over()) realFrame(bot.frame);
    },

    advance: function () {
      var real = realNow();
      // A long gap (a hidden tab, a debugger) is not replayed as a burst of moves.
      var target = bot.clock + Math.min(250, real - bot.lastReal) * bot.speed;
      bot.lastReal = real;

      if (bot.handlePause()) return;

      while (target >= bot.nextMoveAt && !bot.over()) {
        bot.steer();
        var scoreBefore = bot.score();
        bot.clock = bot.nextMoveAt;
        bot.runGameFrames();
        bot.afterMove(bot.score() > scoreBefore);
        // As in snake.html: lastTick advances by the speed that holds after the move.
        bot.lastTick += bot.tickMs();
        bot.nextMoveAt = bot.lastTick + bot.tickMs();
      }
      if (!bot.over()) {
        bot.clock = target;
        bot.runGameFrames();
        if (!bot.food) bot.findFood();
      }
    },

    // The game pauses itself when the tab is hidden. Resume it, and restart the move timing from
    // the moment it resumed, as the game does.
    handlePause: function () {
      var pausedNow = !document.getElementById("pause-overlay").hidden;
      if (pausedNow) {
        if (!document.hidden) document.getElementById("resume-btn").click();
        bot.paused = true;
        return true;
      }
      if (bot.paused) {
        bot.paused = false;
        bot.lastTick = bot.clock;
        bot.nextMoveAt = bot.lastTick + bot.tickMs();
      }
      return false;
    },

    isBody: function (x, y) {
      for (var i = 0; i < bot.body.length; i += 1) {
        if (bot.body[i].x === x && bot.body[i].y === y) return true;
      }
      return false;
    },

    // Picks the next cell and presses the arrow key for it if the snake has to turn.
    steer: function () {
      var head = bot.body[0];
      var tail = bot.body[bot.body.length - 1];
      var target = nextOnCycle(head.x, head.y);

      if (bot.food && bot.body.length < CELLS / 2) {
        var toFood = ahead(head, bot.food);
        var room = ahead(head, tail) - SHORTCUT_MARGIN;
        var best = ahead(head, target);
        STEPS.forEach(function (step) {
          var cell = { x: head.x + step.x, y: head.y + step.y };
          if (cell.x < 0 || cell.y < 0 || cell.x >= COLS || cell.y >= ROWS) return;
          if (bot.isBody(cell.x, cell.y)) return;
          var distance = ahead(head, cell);
          if (distance > best && distance <= toFood && distance < room) {
            best = distance;
            target = cell;
          }
        });
        if (best > 1) bot.shortcuts += 1;
      }

      var wanted = target.x > head.x ? "right" : target.x < head.x ? "left" : target.y > head.y ? "down" : "up";
      if (wanted !== bot.direction) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: KEYS[wanted], bubbles: true, cancelable: true }));
        bot.direction = wanted;
      }
      bot.planned = target;
    },

    afterMove: function (ate) {
      bot.body.unshift(bot.planned);
      if (ate) {
        bot.food = null;
        bot.findFood();
      } else {
        bot.body.pop();
      }
      bot.moves += 1;
    },

    // Finds the apple on the board: the one cell whose centre is drawn red. Right after a move
    // the snake's tail may still be drawn over it; then the next frame looks again.
    findFood: function () {
      var canvas = document.getElementById("board");
      var pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      var size = canvas.width / COLS;
      for (var y = 0; y < ROWS; y += 1) {
        for (var x = 0; x < COLS; x += 1) {
          var i = (Math.floor(y * size + size / 2) * canvas.width + Math.floor(x * size + size / 2)) * 4;
          if (pixels[i] > 200 && pixels[i + 1] < 120 && !bot.isBody(x, y)) {
            bot.food = { x: x, y: y };
            return;
          }
        }
      }
    },

    // Counts the board cells whose centre is drawn in one of the snake's greens.
    snakeCells: function () {
      var canvas = document.getElementById("board");
      var pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      var size = canvas.width / COLS;
      var count = 0;
      for (var y = 0; y < ROWS; y += 1) {
        for (var x = 0; x < COLS; x += 1) {
          var i = (Math.floor(y * size + size / 2) * canvas.width + Math.floor(x * size + size / 2)) * 4;
          if (pixels[i + 1] > 120 && pixels[i] < 100) count += 1;
        }
      }
      return count;
    }
  };

  window.__snakeAutopilot = bot;
  bot.install();
})();
