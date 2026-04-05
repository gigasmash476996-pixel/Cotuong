import React, { useState, useEffect } from 'react';
import { Game } from './engine/Game';
import { EngineAI } from './engine/AI';

const PIECE_LABELS = {
  'K': '帥', 'A': '仕', 'E': '相', 'H': '傌', 'R': '俥', 'C': '炮', 'P': '兵',
  'k': '將', 'a': '士', 'e': '象', 'h': '馬', 'r': '車', 'c': '砲', 'p': '卒'
};

export default function App() {
  const [game, setGame] = useState(new Game());
  const [boardRender, setBoardRender] = useState(game.board);
  const [selectedPos, setSelectedPos] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  
  const [aiLevel, setAiLevel] = useState('smart'); // 'poor' or 'smart'
  const [playerColor, setPlayerColor] = useState('r'); // 'r' or 'b'
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [gameStatus, setGameStatus] = useState('Đang chơi');

  // Kiểm tra lượt AI
  useEffect(() => {
    if (game.turn !== playerColor && !isAiThinking && !gameStatus.includes('thắng') && !gameStatus.includes('hết')) {
      setIsAiThinking(true);
      // Timeout nhỏ để React render UI "Đang suy nghĩ..."
      setTimeout(() => {
        const ai = new EngineAI(game, aiLevel === 'smart');
        const bestMove = ai.getBestMove();
        
        if (bestMove) {
          executeRealMove(bestMove);
        }
        
        setIsAiThinking(false);
      }, 100);
    }
  }, [game.turn, playerColor, isAiThinking, gameStatus]);

  const executeRealMove = (move) => {
    const pieceMoved = game.board[move.fromRow][move.fromCol];
    const record = {
      piece: pieceMoved,
      fromR: move.fromRow, fromC: move.fromCol,
      toR: move.toRow, toC: move.toCol,
      captured: game.board[move.toRow][move.toCol],
      turnColor: game.turn
    };
    game.makeMove(move);
    game.pushRealState();
    setLastMove({ ...move });
    setMoveHistory(prev => [record, ...prev]);
    updateGameState();
  };

  const updateGameState = () => {
    setBoardRender([...game.board.map(r => [...r])]);
    setSelectedPos(null);
    setLegalMoves([]);
    
    // Check game over
    const activeKing = game.findKing(game.turn);
    if (!activeKing) {
      setGameStatus(game.turn === 'r' ? 'Đen thắng!' : 'Đỏ thắng!');
      return;
    }
    if (game.isCheck(game.turn)) {
      // Very basic checkmate detection
      const moves = game.getLegalMoves(game.turn);
      if (moves.length === 0) {
        setGameStatus(game.turn === 'r' ? 'Đen chiếu hết!' : 'Đỏ chiếu hết!');
      } else {
        setGameStatus('Bị Chiếu!');
      }
    } else {
      setGameStatus('Đang chơi');
    }
  };

  const handleSquareClick = (r, c) => {
    if (isAiThinking || gameStatus.includes('thắng') || gameStatus.includes('hết')) return;

    const piece = game.board[r][c];

    // Nếu đã chọn một quân của mình
    if (selectedPos) {
      // Kiểm tra có click vào ô di chuyển hợp lệ không
      const move = legalMoves.find(m => m.toRow === r && m.toCol === c);
      if (move) {
        // Thực hiện nước đi
        executeRealMove(move);
        return;
      }
      
      // Nếu click vào quân khác của mình, chuyển sang chọn quân đó
      if (piece && ((game.turn === 'r' && game.isRed(piece)) || (game.turn === 'b' && game.isBlack(piece)))) {
        selectPiece(r, c);
        return;
      }
      
      // Click ra ngoài thì bỏ chọn
      setSelectedPos(null);
      setLegalMoves([]);
    } else {
      // Chọn quân cờ
      if (piece) {
        if ((game.turn === 'r' && game.isRed(piece)) || (game.turn === 'b' && game.isBlack(piece))) {
          if (game.turn === playerColor) { // Chỉ được chọn nếu đến lượt mình
            selectPiece(r, c);
          }
        }
      }
    }
  };

  const selectPiece = (r, c) => {
    setSelectedPos({r, c});
    const moves = game.getLegalMoves(game.turn);
    const pieceMoves = moves.filter(m => m.fromRow === r && m.fromCol === c);
    setLegalMoves(pieceMoves);
  };

  const handleRestart = () => {
    const newGame = new Game();
    setGame(newGame);
    setBoardRender([...newGame.board.map(r => [...r])]);
    setSelectedPos(null);
    setLegalMoves([]);
    setLastMove(null);
    setMoveHistory([]);
    setGameStatus('Đang chơi');
    setIsAiThinking(false);
  };

  return (
    <div className="app-container">
      <div className="controls">
        <select value={playerColor} onChange={(e) => setPlayerColor(e.target.value)}>
          <option value="r">Bạn cầm Đỏ (Đi trước)</option>
          <option value="b">Bạn cầm Đen (Đi sau)</option>
        </select>
        
        <select value={aiLevel} onChange={(e) => setAiLevel(e.target.value)}>
          <option value="poor">AI Gà mờ (Depth 2, Không chiến thuật)</option>
          <option value="smart">AI Thông Minh hơn (Depth 3, Thiên la địa võng)</option>
        </select>
        
        <button onClick={handleRestart}>Bắt đầu mới</button>
      </div>

      <div className="game-layout" style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
        <div className="board-wrapper">
          <div className="board-grid">
            {Array.from({ length: 8 * 9 }).map((_, i) => (
              <div key={i} className="board-cell"></div>
          ))}
          <div className="river-bg"></div>
          <div className="river-text">楚 河 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 漢 界</div>
          <div className="palace-line-1 ps-1"></div><div className="palace-line-2 ps-2"></div>
          <div className="palace-line-1 ps-3"></div><div className="palace-line-2 ps-4"></div>
        </div>

          <div className="intersections">
            {boardRender.map((rowArr, rowIndex) => 
              rowArr.map((p, colIndex) => {
                const isSelected = selectedPos?.r === rowIndex && selectedPos?.c === colIndex;
                const isLegalMove = legalMoves.find(m => m.toRow === rowIndex && m.toCol === colIndex);
                const isStartedHere = lastMove?.fromRow === rowIndex && lastMove?.fromCol === colIndex;
                const isEndedHere = lastMove?.toRow === rowIndex && lastMove?.toCol === colIndex;

                return (
                  <div key={`${rowIndex}-${colIndex}`} className="point" onClick={() => handleSquareClick(rowIndex, colIndex)}>
                    {(isStartedHere || isEndedHere) && <div className="last-move-highlight"></div>}
                    {p && (
                      <div className={`piece ${game.isRed(p) ? 'red' : 'black'} ${isSelected ? 'selected' : ''}`}>
                        {PIECE_LABELS[p]}
                      </div>
                    )}
                    {isLegalMove && (
                      <div className={`valid-move ${p ? 'capture' : ''}`}></div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="history-panel">
          <h3 style={{ margin: '0 0 1rem 0', color: '#f1c40f', borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '0.5rem' }}>Lịch sử Nước đi</h3>
          <div className="history-list" style={{ maxHeight: '550px', overflowY: 'auto' }}>
            {moveHistory.length === 0 && <span style={{ opacity: 0.6 }}>Chưa có nước đi nào</span>}
            {moveHistory.map((m, i) => (
              <div key={i} style={{ marginBottom: '0.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.5rem', borderRadius: '4px', fontSize: '0.9rem' }}>
                <strong style={{ color: m.turnColor === 'r' ? '#e74c3c' : '#3498db' }}>
                  {m.turnColor === 'r' ? 'Đỏ' : 'Đen'}
                </strong>: {PIECE_LABELS[m.piece]} 
                ({m.fromR}, {m.fromC}) <span style={{ color: '#ccc' }}>➡️</span> ({m.toR}, {m.toC})
                {m.captured && <span style={{ color: '#e74c3c' }}> ⚔️ {PIECE_LABELS[m.captured]}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <div className="status-panel">
        {isAiThinking ? <span className="loading">AI đang suy nghĩ tốn nilon ráp nối...</span> : (
          <span style={{ color: gameStatus.includes('Đỏ thắng') ? '#c0392b' : gameStatus.includes('Đen thắng') ? '#2c3e50' : 'white'}}>
            {gameStatus !== 'Đang chơi' ? gameStatus : (game.turn === playerColor ? 'Đến lượt bạn' : 'Đến lượt AI')}
          </span>
        )}
      </div>
    </div>
  );
}
