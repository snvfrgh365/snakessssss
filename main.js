const GRID_SIZE = 30;

const gameBoard = document.getElementById('gameBoard');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const scoreEl = document.getElementById('score');

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 0, y: 0 };
let score = 0;
let speed = 200;
let gameInterval = null;
let isRunning = false;

function getCell(x, y) {
  return gameBoard.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
}

function initBoard() {
  gameBoard.innerHTML = '';

  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.x = x;
      cell.dataset.y = y;
      gameBoard.appendChild(cell);
    }
  }
}

function updateScore() {
  scoreEl.textContent = `Score: ${score}`;
}

function placeFood() {
  food = {
    x: Math.floor(Math.random() * GRID_SIZE),
    y: Math.floor(Math.random() * GRID_SIZE),
  };
}

function clearBoardClasses() {
  gameBoard.querySelectorAll('.cell').forEach((cell) => {
    cell.classList.remove('snake', 'food');
  });
}

function draw() {
  clearBoardClasses();

  const foodCell = getCell(food.x, food.y);
  if (foodCell) {
    foodCell.classList.add('food');
  }

  snake.forEach((segment) => {
    const snakeCell = getCell(segment.x, segment.y);
    if (snakeCell) {
      snakeCell.classList.add('snake');
    }
  });
}

function wrapPosition(position) {
  let wrappedX = position.x;
  let wrappedY = position.y;

  if (wrappedX < 0) wrappedX = GRID_SIZE - 1;
  if (wrappedX >= GRID_SIZE) wrappedX = 0;
  if (wrappedY < 0) wrappedY = GRID_SIZE - 1;
  if (wrappedY >= GRID_SIZE) wrappedY = 0;

  return { x: wrappedX, y: wrappedY };
}

function isSelfCollision(head) {
  return snake.some((segment) => segment.x === head.x && segment.y === head.y);
}

function stopLoop() {
  if (gameInterval !== null) {
    clearInterval(gameInterval);
    gameInterval = null;
  }
}

function startLoop() {
  stopLoop();
  gameInterval = setInterval(gameTick, speed);
}

function gameOver() {
  stopLoop();
  isRunning = false;
  alert('Game Over');
}

function gameTick() {
  direction = { ...nextDirection };

  const currentHead = snake[0];
  const rawHead = {
    x: currentHead.x + direction.x,
    y: currentHead.y + direction.y,
  };

  const newHead = wrapPosition(rawHead);

  if (isSelfCollision(newHead)) {
    gameOver();
    return;
  }

  snake.unshift(newHead);

  const hasEatenFood = newHead.x === food.x && newHead.y === food.y;
  if (hasEatenFood) {
    score += 1;
    updateScore();

    placeFood();

    speed = Math.max(10, speed - 2);
    startLoop();
  } else {
    snake.pop();
  }

  draw();
}

function resetGame() {
  stopLoop();

  snake = [
    { x: 5, y: 5 },
    { x: 4, y: 5 },
    { x: 3, y: 5 },
  ];

  direction = { x: 1, y: 0 };
  nextDirection = { ...direction };
  score = 0;
  speed = 200;
  isRunning = true;

  updateScore();
  initBoard();
  placeFood();
  draw();
  startLoop();
}

function handleDirectionInput(key) {
  if (!isRunning) {
    return;
  }

  if (key === 'ArrowUp' && direction.y !== 1) {
    nextDirection = { x: 0, y: -1 };
  } else if (key === 'ArrowDown' && direction.y !== -1) {
    nextDirection = { x: 0, y: 1 };
  } else if (key === 'ArrowLeft' && direction.x !== 1) {
    nextDirection = { x: -1, y: 0 };
  } else if (key === 'ArrowRight' && direction.x !== -1) {
    nextDirection = { x: 1, y: 0 };
  }
}

startBtn.addEventListener('click', () => {
  resetGame();
});

pauseBtn.addEventListener('click', () => {
  if (!isRunning) {
    return;
  }

  if (gameInterval === null) {
    startLoop();
  } else {
    stopLoop();
  }
});

window.addEventListener('keydown', (event) => {
  handleDirectionInput(event.key);
});

initBoard();
updateScore();
