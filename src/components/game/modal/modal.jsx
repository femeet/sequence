import React, {useEffect, useRef} from "react";
import ReactDom from "react-dom";
import './modal.css';
import {Card} from "../boardControl/boardControl";

/**
 * Yes/No confirmation for Jacks and trading in a dead card.
 * Closes on No, Escape, or a click outside.
 */
export const Modal = ({action, modal, setShowModal}) => {
    const yesRef = useRef();

    const close = () => setShowModal(false);

    // Keep clear of the square being changed: low on the screen for the top rows, high for the bottom rows
    const placement = modal.row === undefined ? "" : modal.row < 5 ? "place-bottom" : "place-top";

    const confirm = () => {
        action(modal.row, modal.col, modal.card);
        setShowModal(false);
    }

    useEffect(() => {
        yesRef.current.focus();
        const onKey = (e) => { if (e.key === "Escape") setShowModal(false); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [setShowModal]);

    return ReactDom.createPortal(
        <div className={`container ${placement}`} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
            <div className={`modal ${modal.tone || ""}`} role="dialog" aria-modal="true"
                 aria-labelledby="modal-title" aria-describedby="modal-detail">
                {modal.card && <div className="modal-card"><Card card={modal.card}/></div>}
                <div className="modal-wrapper">
                    <h2 id="modal-title">{modal.message}</h2>
                    {modal.detail && <p id="modal-detail">{modal.detail}</p>}
                    <div className="input">
                        <button onClick={confirm} className="yes" ref={yesRef}>Yes</button>
                        <button onClick={close} className="no">No</button>
                    </div>
                </div>
            </div>
        </div>,
        document.getElementById("prompt")
    );
};

export default Modal;
