import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';

const ConfirmContext = createContext(() => Promise.resolve(false));

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const dialog = useRef(null);

  const confirm = useCallback((options) => new Promise((resolve) => setRequest({ ...options, resolve })), []);
  const value = useMemo(() => confirm, [confirm]);

  useEffect(() => {
    const element = dialog.current;
    if (request && element && !element.open) element.showModal();
  }, [request]);

  function close(result) {
    dialog.current?.close();
    request?.resolve(result);
    setRequest(null);
  }

  return <ConfirmContext.Provider value={value}>
    {children}
    <dialog ref={dialog} className="confirm-dialog" onCancel={(event) => { event.preventDefault(); close(false); }} onClick={(event) => { if (event.target === dialog.current) close(false); }}>
      {request && <div className="confirm-body">
        <span className="confirm-icon"><Icon name="trash" size={22} /></span>
        <h2>{request.title}</h2>
        <p>{request.message}</p>
        <div className="confirm-actions">
          <button type="button" className="btn btn-outline-secondary" onClick={() => close(false)}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={() => close(true)} autoFocus>{request.confirmLabel || 'Delete'}</button>
        </div>
      </div>}
    </dialog>
  </ConfirmContext.Provider>;
}

export const useConfirm = () => useContext(ConfirmContext);
