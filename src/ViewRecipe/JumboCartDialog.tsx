import React, { useEffect, useState } from 'react';
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from "@mui/material";
import axios from 'axios';
import { translate } from "../utils.js";
import { useApplicationContext } from "../Components/ApplicationContext/useApplicationContext.js";

interface JumboProduct {
    sku: string;
    title: string;
    quantity: string;
    unit: string;
    price?: number;
    available: boolean;
}

interface JumboMatch {
    ingredient: string;
    query: string;
    products: JumboProduct[];
}

const SKIP = "";

const formatPrice = (cents?: number) => cents === undefined ? "" : ` - € ${(cents / 100).toFixed(2).replace(".", ",")}`;

const JumboCartDialog: React.FC<{ open: boolean; ingredients: string[]; onClose: () => void }> = ({ open, ingredients, onClose }) => {
    const { language, apiFetch, showError, showMessage } = useApplicationContext();
    const [matches, setMatches] = useState<JumboMatch[]>([]);
    const [selection, setSelection] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [adding, setAdding] = useState(false);
    const [problem, setProblem] = useState<string>();

    const handleError = (error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 503) {
            setProblem(translate("jumboNotConfigured", language));
        } else {
            setProblem(translate("jumboFailed", language));
            showError(error);
        }
    };

    useEffect(() => {
        if (!open || ingredients.length === 0) return;
        let cancelled = false;
        setLoading(true);
        setProblem(undefined);
        setMatches([]);
        apiFetch<JumboMatch[]>("/api/jumbo/search", "POST", { ingredients })
            .then(response => {
                if (cancelled) return;
                setMatches(response.data);
                setSelection(response.data.map(match => match.products.find(product => product.available)?.sku ?? SKIP));
            })
            .catch(error => { if (!cancelled) handleError(error); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, ingredients, apiFetch]);

    const chosen = matches.flatMap((match, index) => {
        const product = match.products.find(candidate => candidate.sku === selection[index]);
        return product ? [{ sku: product.sku, quantity: 1, unit: product.unit }] : [];
    });

    const addToCart = async () => {
        setAdding(true);
        try {
            await apiFetch("/api/jumbo/basket", "POST", { items: chosen });
            showMessage(translate("jumboAdded", language));
            onClose();
        } catch (error) {
            handleError(error);
        } finally {
            setAdding(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle>{translate("addToJumbo", language)}</DialogTitle>
            <DialogContent>
                {loading && <CircularProgress />}
                {problem && <Typography color="error">{problem}</Typography>}
                {matches.map((match, index) => (
                    <TextField
                        key={match.ingredient}
                        select
                        fullWidth
                        margin="normal"
                        label={match.ingredient}
                        value={selection[index] ?? SKIP}
                        onChange={event => setSelection(current => current.map((value, i) => i === index ? event.target.value : value))}
                    >
                        <MenuItem value={SKIP}>{translate("jumboSkip", language)}</MenuItem>
                        {match.products.map(product => (
                            <MenuItem key={product.sku} value={product.sku} disabled={!product.available}>
                                {`${product.title} (${product.quantity})${formatPrice(product.price)}`}
                            </MenuItem>
                        ))}
                    </TextField>
                ))}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>{translate("Cancel", language)}</Button>
                <Button onClick={addToCart} variant="contained" disabled={loading || adding || chosen.length === 0}>
                    {translate("jumboAddCount", language)} ({chosen.length})
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default JumboCartDialog;
