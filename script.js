import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getFirestore, doc, setDoc, getDoc, onSnapshot, updateDoc } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// 🧩 Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyBSaKTzhqAU7EGgB2R614dx6LYUHmak2hE",
  authDomain: "tictactoe-72e15.firebaseapp.com",
  projectId: "tictactoe-72e15",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let player = null;
let currentLobbyId = null;
let lobbyRef = null;
let board = Array(9).fill("");
let turn = "X";
let pieces = { X: 0, O: 0 };
let piecesOrder = { X: [], O: [] }; // store order of placements (oldest first)

// Elements
const boardEl = document.getElementById("board");
const gameEl = document.getElementById("game");
const turnText = document.getElementById("turnText");
const shareLink = document.getElementById("shareLink");
const newGameBtn = document.getElementById("newGameBtn");

// 🧩 Create board cells
boardEl.innerHTML = "";
for (let i = 0; i < 9; i++) {
  const cell = document.createElement("div");
  cell.id = `cell-${i}`;
  cell.className = "w-20 h-20 bg-gray-700 flex items-center justify-center text-3xl font-bold cursor-pointer rounded";
  cell.addEventListener("click", () => makeMove(i));
  boardEl.appendChild(cell);
}

document.getElementById("createLobby").onclick = async () => {
  const lobbyId = document.getElementById("lobbyId").value.trim() || generateLobbyId();
  currentLobbyId = lobbyId;
  lobbyRef = doc(db, "lobbies", lobbyId);
  await setDoc(lobbyRef, { board, turn, pieces, piecesOrder, players: ["X"], winner: null });
  player = "X";
  startGame(lobbyId);
};

document.getElementById("joinLobby").onclick = async () => {
  const lobbyId = document.getElementById("lobbyId").value.trim();
  currentLobbyId = lobbyId;
  joinLobby(lobbyId);
};

// Auto-join via link
const urlParams = new URLSearchParams(window.location.search);
const lobbyParam = urlParams.get("lobby");
if (lobbyParam) {
  currentLobbyId = lobbyParam;
  joinLobby(lobbyParam, true);
}

async function joinLobby(lobbyId, auto = false) {
  lobbyRef = doc(db, "lobbies", lobbyId);
  const snap = await getDoc(lobbyRef);
  if (snap.exists()) {
    const data = snap.data();
    if (data.players.includes("O")) {
      alert("This lobby is full!");
      return;
    }
    await updateDoc(lobbyRef, { players: ["X", "O"] });
    player = "O";
    startGame(lobbyId);
  } else if (!auto) {
    alert("Lobby not found!");
  }
}

function generateLobbyId() {
  return Math.random().toString(36).substring(2, 7);
}

function startGame(lobbyId) {
  document.getElementById("lobby-setup").classList.add("hidden");
  gameEl.classList.remove("hidden");
  newGameBtn.classList.remove("hidden");

  // ✅ Show lobby name instead of share link
  shareLink.innerHTML = `Lobby: <span class="text-blue-400 font-semibold">${lobbyId}</span>`;

  onSnapshot(doc(db, "lobbies", lobbyId), (snap) => {
    const data = snap.data();
    if (!data) return;

    board = data.board || Array(9).fill("");
    turn = data.turn || "X";
    pieces = data.pieces || { X: 0, O: 0 };
    piecesOrder = data.piecesOrder || { X: [], O: [] };

    renderBoard();

    if (data.players.length < 2) {
    turnText.textContent = "Waiting for another player to join...";
      return;
    }

    if (data.winner) {
      turnText.textContent = `${data.winner} wins!`;
    } else {
      turnText.textContent = `Turn: ${turn} (${player === turn ? "Your move" : "Opponent's move"})`;
    }
  });
}


async function makeMove(i) {
  if (turn !== player) return;
  if (board[i] !== "") return;

  if (pieces[player] < 3) {
    // Place new piece
    board[i] = player;
    pieces[player]++;
    piecesOrder[player].push(i);
  } else {
    // Move the oldest piece (FIFO)
    const oldestIndex = piecesOrder[player][0];
    board[oldestIndex] = "";
    board[i] = player;
    piecesOrder[player].shift();
    piecesOrder[player].push(i);
  }

  if (checkWin(player)) {
    await updateDoc(lobbyRef, { board, winner: player, pieces, piecesOrder });
  } else {
    await updateDoc(lobbyRef, {
      board,
      turn: turn === "X" ? "O" : "X",
      pieces,
      piecesOrder,
    });
  }
}

function checkWin(p) {
  const wins = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  return wins.some(([a, b, c]) => board[a] === p && board[b] === p && board[c] === p);
}

function renderBoard() {
  board.forEach((val, i) => {
    const cell = document.getElementById(`cell-${i}`);
    cell.textContent = val;

    // remove highlight
    cell.classList.remove("ring-4", "ring-yellow-400");

    // highlight oldest tile for current player
    if (val === player && pieces[player] === 3) {
      const oldest = piecesOrder[player][0];
      if (oldest === i) {
        cell.classList.add("ring-4", "ring-yellow-400");
      }
    }
  });
}

async function newGameSameLobby() {
  if (!currentLobbyId) return;
  const lobbyRef = doc(db, "lobbies", currentLobbyId);
  await updateDoc(lobbyRef, {
    board: Array(9).fill(""),
    turn: "X",
    pieces: { X: 0, O: 0 },
    piecesOrder: { X: [], O: [] },
    winner: null,
  });
}

newGameBtn.addEventListener("click", newGameSameLobby);
