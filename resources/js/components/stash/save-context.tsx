import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
} from 'react';
import type { ReactNode } from 'react';

export type SavePrefill = {
    url?: string;
    title?: string;
    notes?: string;
};

type SaveContextValue = {
    open: boolean;
    initialFiles: File[];
    prefill: SavePrefill;
    openSave: (files?: File[], prefill?: SavePrefill) => void;
    setOpen: (open: boolean) => void;
};

const SaveContext = createContext<SaveContextValue | null>(null);

export function SaveProvider({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const [initialFiles, setInitialFiles] = useState<File[]>([]);
    const [prefill, setPrefill] = useState<SavePrefill>({});

    const openSave = useCallback(
        (files: File[] = [], data: SavePrefill = {}) => {
            setInitialFiles(files);
            setPrefill(data);
            setOpen(true);
        },
        [],
    );

    const value = useMemo(
        () => ({ open, initialFiles, prefill, openSave, setOpen }),
        [open, initialFiles, prefill, openSave],
    );

    return (
        <SaveContext.Provider value={value}>{children}</SaveContext.Provider>
    );
}

export function useSave(): SaveContextValue {
    const ctx = useContext(SaveContext);
    if (!ctx) {
        throw new Error('useSave must be used inside SaveProvider');
    }

    return ctx;
}
