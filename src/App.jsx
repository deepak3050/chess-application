import React, { useEffect, useRef, useState } from "react";

const tileSize = 60;
const boardSize = 8;

const initialBoard = () => {
  return [
    ["r", "n", "b", "q", "k", "b", "n", "r"],
    ["p", "p", "p", "p", "p", "p", "p", "p"],
    Array(8).fill(""),
    Array(8).fill(""),
    Array(8).fill(""),
    Array(8).fill(""),
    ["P", "P", "P", "P", "P", "P", "P", "P"],
    ["R", "N", "B", "Q", "K", "B", "N", "R"],
  ];
};

const isWhitePiece = (piece) => piece === piece.toUpperCase();

export default function ChessGame() {
  const canvasRef = useRef(null);
  const [board, setBoard] = useState(initialBoard);
  const [selected, setSelected] = useState(null);
  const [possibleMoves, setPossibleMoves] = useState([]);
  const [turn, setTurn] = useState("white");
  const [timers, setTimers] = useState({ white: 300, black: 300 });
  const [gameStatus, setGameStatus] = useState("");
  const intervalRef = useRef(null);

  useEffect(() => {
    drawBoard();
    checkGameStatus();
  }, [board, selected, possibleMoves, turn]);
  // Find king position for a color
  const findKing = (isWhite) => {
    const king = isWhite ? "K" : "k";
    for (let row = 0; row < boardSize; row++) {
      for (let col = 0; col < boardSize; col++) {
        if (board[row][col] === king) return { row, col };
      }
    }
    return null;
  };

  // Check if a king is threatened (in check)
  const isKingInCheck = (isWhite, customBoard = null) => {
    const b = customBoard || board;
    const kingPos = (() => {
      const king = isWhite ? "K" : "k";
      for (let row = 0; row < boardSize; row++) {
        for (let col = 0; col < boardSize; col++) {
          if (b[row][col] === king) return { row, col };
        }
      }
      return null;
    })();
    if (!kingPos) return false;
    for (let row = 0; row < boardSize; row++) {
      for (let col = 0; col < boardSize; col++) {
        const piece = b[row][col];
        if (piece && isWhitePiece(piece) !== isWhite) {
          if (isValidMove.call({ board: b }, { row, col }, kingPos, piece)) {
            return true;
          }
        }
      }
    }
    return false;
  };

  // Check for game over or checkmate
  const checkGameStatus = () => {
    const whiteKing = findKing(true);
    const blackKing = findKing(false);
    if (!whiteKing) {
      setGameStatus("Game Over! Black wins.");
      return;
    }
    if (!blackKing) {
      setGameStatus("Game Over! White wins.");
      return;
    }

    // Check for checkmate (king in check and no legal moves)
    const isWhiteTurn = turn === "white";
    const kingPos = findKing(isWhiteTurn);
    if (isKingInCheck(isWhiteTurn)) {
      // Try all possible moves for current player, see if any escape check
      let hasEscape = false;
      for (let row = 0; row < boardSize; row++) {
        for (let col = 0; col < boardSize; col++) {
          const piece = board[row][col];
          if (piece && isWhitePiece(piece) === isWhiteTurn) {
            const moves = getPossibleMoves({ row, col }, piece);
            for (const move of moves) {
              // Simulate move
              const newBoard = board.map(r => [...r]);
              newBoard[move.row][move.col] = piece;
              newBoard[row][col] = "";
              if (!isKingInCheck(isWhiteTurn, newBoard)) {
                hasEscape = true;
                break;
              }
            }
            if (hasEscape) break;
          }
        }
        if (hasEscape) break;
      }
      if (!hasEscape) {
        setGameStatus("Checkmate! " + (isWhiteTurn ? "White" : "Black") + " king is checkmated. Game Over!");
        return;
      } else {
        setGameStatus("Check! " + (isWhiteTurn ? "White" : "Black") + " king in danger.");
        return;
      }
    }
    setGameStatus("");
  };

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setTimers((t) => ({
        ...t,
        [turn]: t[turn] - 1 >= 0 ? t[turn] - 1 : 0,
      }));
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [turn]);

  const drawBoard = () => {
    const ctx = canvasRef.current.getContext("2d");
    // Unicode chess piece mapping (actual characters)
    const pieceIcons = {
      'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
      'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟',
    };
    for (let row = 0; row < boardSize; row++) {
      for (let col = 0; col < boardSize; col++) {
        const isWhite = (row + col) % 2 === 0;
        ctx.fillStyle = isWhite ? "#f0d9b5" : "#b58863";
        ctx.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);

        // Highlight possible moves
        if (possibleMoves.some(m => m.row === row && m.col === col)) {
          ctx.save();
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = "#4caf50";
          ctx.beginPath();
          ctx.arc(col * tileSize + tileSize / 2, row * tileSize + tileSize / 2, tileSize / 4, 0, 2 * Math.PI);
          ctx.fill();
          ctx.restore();
        }

        if (selected?.row === row && selected?.col === col) {
          ctx.strokeStyle = "yellow";
          ctx.lineWidth = 4;
          ctx.strokeRect(col * tileSize, row * tileSize, tileSize, tileSize);
        }

        const piece = board[row][col];
        if (piece) {
          ctx.fillStyle = isWhitePiece(piece) ? "#fff" : "#222";
          ctx.font = `${tileSize * 0.8}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const icon = pieceIcons[piece] || piece;
          ctx.fillText(icon, col * tileSize + tileSize / 2, row * tileSize + tileSize / 2 + 2);
        }
      }
    }
  };
  // Get all possible moves for a piece at a position
  const getPossibleMoves = (from, piece) => {
    const moves = [];
    for (let row = 0; row < boardSize; row++) {
      for (let col = 0; col < boardSize; col++) {
        if (isValidMove(from, { row, col }, piece)) {
          moves.push({ row, col });
        }
      }
    }
    return moves;
  };

  const isValidMove = function(from, to, piece) {
    // Use this.board if present (for simulation), else global board
    const b = this && this.board ? this.board : board;
    const dx = to.col - from.col;
    const dy = to.row - from.row;

    const target = b[to.row][to.col];
    const movingWhite = isWhitePiece(piece);
    if (target && isWhitePiece(target) === movingWhite) return false;

    switch (piece.toLowerCase()) {
      case "p": {
        const dir = movingWhite ? -1 : 1;
        const startRow = movingWhite ? 6 : 1;
        if (dx === 0 && dy === dir && !target) return true;
        if (dx === 0 && dy === 2 * dir && from.row === startRow && !target && !b[from.row + dir][from.col]) return true;
        if (Math.abs(dx) === 1 && dy === dir && target) return true;
        return false;
      }
      case "r": return dx === 0 || dy === 0;
      case "n": return (Math.abs(dx) === 2 && Math.abs(dy) === 1) || (Math.abs(dx) === 1 && Math.abs(dy) === 2);
      case "b": return Math.abs(dx) === Math.abs(dy);
      case "q": return dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy);
      case "k": return Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
      default: return false;
    }
  };

  const handleClick = (e) => {
    if (gameStatus.startsWith("Game Over")) return; // Prevent moves after game ends
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) / tileSize);
    const row = Math.floor((e.clientY - rect.top) / tileSize);
    const clickedPiece = board[row][col];

    if (selected) {
      const piece = board[selected.row][selected.col];
      const movingWhite = isWhitePiece(piece);
      if ((turn === "white" && !movingWhite) || (turn === "black" && movingWhite)) {
        setSelected(null);
        setPossibleMoves([]);
        return;
      }
      if (possibleMoves.some(m => m.row === row && m.col === col)) {
        const newBoard = board.map((r) => [...r]);
        newBoard[row][col] = piece;
        newBoard[selected.row][selected.col] = "";
        setBoard(newBoard);
        setSelected(null);
        setPossibleMoves([]);
        setTurn(turn === "white" ? "black" : "white");
      } else {
        setSelected(null);
        setPossibleMoves([]);
      }
    } else if (clickedPiece) {
      const isWhite = isWhitePiece(clickedPiece);
      if ((turn === "white" && isWhite) || (turn === "black" && !isWhite)) {
        setSelected({ row, col });
        setPossibleMoves(getPossibleMoves({ row, col }, clickedPiece));
      }
    }
  };

  return (
    <div className="flex flex-col items-center p-4">
      <div className="text-lg font-bold mb-2">Chess Game</div>
      <canvas
        ref={canvasRef}
        width={tileSize * boardSize}
        height={tileSize * boardSize}
        onClick={handleClick}
        className="border border-black"
      />
      <div className="mt-4">
        <div>White Timer: {timers.white}s</div>
        <div>Black Timer: {timers.black}s</div>
        <div className="mt-2">Current Turn: {turn}</div>
        {gameStatus && (
          <div className="mt-2 text-xl font-bold text-red-600">{gameStatus}</div>
        )}
        <div className="mt-4 text-sm text-gray-600">
          <p>Rules:</p>
          <ul className="list-disc ml-6">
            <li>White goes first.</li>
            <li>Only the current player's pieces can be moved.</li>
            <li>Each player has 5 minutes (300s).</li>
            <li>Pawns move forward, capture diagonally.</li>
            <li>Rooks, Knights, Bishops, Queens, and Kings follow basic movement rules.</li>
            <li>No special rules (check, checkmate, castling, en passant) implemented yet.</li>
            <li>Game ends when a king is captured.</li>
            <li>Checkmate is shown if a king is in danger.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
