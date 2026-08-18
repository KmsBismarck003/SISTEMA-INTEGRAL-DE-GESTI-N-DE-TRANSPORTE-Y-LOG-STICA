import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { isValidImageSrc } from '../../utils';

interface PhotoViewerModalProps {
  isOpen: boolean;
  photoUrl?: string | null;
  onClose: () => void;
}

export const PhotoViewerModal: React.FC<PhotoViewerModalProps> = ({
  isOpen,
  photoUrl,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Visualizador de Evidencias"
    >
      <div className="flex flex-col items-center gap-4">
        {photoUrl && isValidImageSrc(photoUrl) ? (
          <img
            src={photoUrl}
            alt="Evidencia ampliada"
            className="max-w-full max-h-[500px] rounded-md object-contain border border-[var(--border-base)]"
          />
        ) : (
          <div className="w-full max-w-md text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-lg py-10">
            No hay una imagen válida para mostrar.
          </div>
        )}
        <Button variant="secondary" className="w-full justify-center" onClick={onClose}>
          Cerrar Vista
        </Button>
      </div>
    </Modal>
  );
};