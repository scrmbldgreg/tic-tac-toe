import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getFirestore, doc, onSnapshot, getDoc } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// 🔥 Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyBSaKTzhqAU7EGgB2R614dx6LYUHmak2hE",
  authDomain: "tictactoe-72e15.firebaseapp.com",
  projectId: "tictactoe-72e15",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const boardEl = document.getElementById("board");
const viewerEl = document.getElementById("viewer");
const lobbyName = document.getElementById("lobbyName");
const playerList = document.getElementById("playerList");
const turnText = document.getElementById("turnText");

// create static cells
for (let i = 0; i < 9; i++) {
  const cell = document.createElement("div");
  cell.id = `cell-${i}`;
  cell.className =
    "w-20 h-20 bg-gray-700 flex items-center justify-center text-3xl font-bold rounded";
  boardEl.appendChild(cell);
}

// handle join
document.getElementById("viewLobby").onclick = async () => {
  const lobbyId = document.getElementById("lobbyId").value.trim();
  if (!lobbyId) return alert("Enter a lobby ID!");
  startViewer(lobbyId);
};

// auto-view via link
const params = new URLSearchParams(window.location.search);
const lobbyParam = params.get("lobby");
if (lobbyParam) startViewer(lobbyParam);

function startViewer(lobbyId) {
  document.getElementById("setup").classList.add("hidden");
  viewerEl.classList.remove("hidden");

  lobbyName.textContent = `Lobby: ${lobbyId}`;

  const lobbyRef = doc(db, "lobbies", lobbyId);
  onSnapshot(lobbyRef, (snap) => {
    if (!snap.exists()) {
      turnText.textContent = "Lobby not found ❌";
      return;
    }
    const data = snap.data();
    renderBoard(data.board || Array(9).fill(""));
    playerList.textContent = `Players: ${data.players?.join(" vs ") || "Waiting..."}`;

    if (data.winner) {
      turnText.textContent = `${data.winner} wins! 🎉`;
    } else if ((data.players || []).length < 2) {
      turnText.textContent = "Waiting for players...";
    } else {
      turnText.textContent = `Turn: ${data.turn}`;
    }
  });
}

function renderBoard(board) {
  board.forEach((val, i) => {
    const cell = document.getElementById(`cell-${i}`);
    cell.textContent = val;
  });
}
