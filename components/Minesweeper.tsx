import React, { useState, useEffect } from 'react';

export const Minesweeper = () => {
    const ROWS = 10;
    const COLS = 10;
    const MINES = 15;

    const [board, setBoard] = useState<any[]>([]);
    const [gameOver, setGameOver] = useState(false);
    const [win, setWin] = useState(false);

    useEffect(() => {
        initBoard();
    }, []);

    const initBoard = () => {
        let newBoard = Array(ROWS).fill(null).map(() => Array(COLS).fill({ isMine: false, isRevealed: false, count: 0, flagged: false }));
        // Map mines
        let minesPlaced = 0;
        while (minesPlaced < MINES) {
            let r = Math.floor(Math.random() * ROWS);
            let c = Math.floor(Math.random() * COLS);
            if (!newBoard[r][c].isMine) {
                newBoard[r][c] = { ...newBoard[r][c], isMine: true };
                minesPlaced++;
            }
        }
        // Count neighbors
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (!newBoard[r][c].isMine) {
                    let count = 0;
                    for (let x = -1; x <= 1; x++) {
                        for (let y = -1; y <= 1; y++) {
                            if (r + x >= 0 && r + x < ROWS && c + y >= 0 && c + y < COLS) {
                                if (newBoard[r + x][c + y].isMine) count++;
                            }
                        }
                    }
                    newBoard[r][c] = { ...newBoard[r][c], count };
                }
            }
        }
        setBoard(newBoard);
        setGameOver(false);
        setWin(false);
    };

    const handleCellClick = (r: number, c: number) => {
        if (gameOver || win || board[r][c].isRevealed || board[r][c].flagged) return;

        let newBoard = [...board.map(row => [...row])];
        
        if (newBoard[r][c].isMine) {
            setGameOver(true);
            // reveal all mines
            newBoard = newBoard.map(row => row.map(cell => cell.isMine ? { ...cell, isRevealed: true } : cell));
        } else {
            const reveal = (row: number, col: number) => {
                if (row < 0 || row >= ROWS || col < 0 || col >= COLS || newBoard[row][col].isRevealed || newBoard[row][col].flagged) return;
                newBoard[row][col] = { ...newBoard[row][col], isRevealed: true };
                if (newBoard[row][col].count === 0 && !newBoard[row][col].isMine) {
                    for (let x = -1; x <= 1; x++) {
                        for (let y = -1; y <= 1; y++) {
                            reveal(row + x, col + y);
                        }
                    }
                }
            };
            reveal(r, c);
            
            // Check win
            let unrevealedSafe = 0;
            newBoard.forEach(row => row.forEach(cell => {
                if (!cell.isMine && !cell.isRevealed) unrevealedSafe++;
            }));
            if (unrevealedSafe === 0) setWin(true);
        }
        setBoard(newBoard);
    };

    const toggleFlag = (e: React.MouseEvent, r: number, c: number) => {
        e.preventDefault();
        if (gameOver || win || board[r][c].isRevealed) return;
        let newBoard = [...board.map(row => [...row])];
        newBoard[r][c] = { ...newBoard[r][c], flagged: !newBoard[r][c].flagged };
        setBoard(newBoard);
    };

    return (
        <div className="w-full h-full bg-[#c0c0c0] flex flex-col font-mono text-black border-2 border-white border-r-gray-700 border-b-gray-700 p-1">
            <div className="bg-[#000080] text-white font-bold p-1 flex justify-between">
                <span>Minesweeper</span>
                <button onClick={initBoard} className="bg-[#c0c0c0] text-black px-2 border-2 border-white border-r-gray-700 border-b-gray-700">R</button>
            </div>
            {gameOver && <div className="text-red-600 font-bold text-center my-2">BOOM! Game Over</div>}
            {win && <div className="text-green-600 font-bold text-center my-2">You Win!</div>}
            <div className="flex-grow flex items-center justify-center p-4">
                <div className="grid grid-cols-10 gap-0 border-2 border-gray-700 border-r-white border-b-white bg-gray-400 p-1">
                    {board.map((row, r) => (
                        row.map((cell: any, c: number) => (
                            <div 
                                key={`${r}-${c}`}
                                onClick={() => handleCellClick(r, c)}
                                onContextMenu={(e) => toggleFlag(e, r, c)}
                                className={`w-6 h-6 flex flex-col items-center justify-center text-xs font-bold leading-none select-none ${cell.isRevealed ? 'bg-[#c0c0c0] border border-gray-500' : 'bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-gray-700 border-b-gray-700'}`}
                            >
                                {cell.isRevealed ? (
                                    cell.isMine ? '💣' : (cell.count > 0 ? cell.count : '')
                                ) : (
                                    cell.flagged ? '🚩' : ''
                                )}
                            </div>
                        ))
                    ))}
                </div>
            </div>
        </div>
    );
};
