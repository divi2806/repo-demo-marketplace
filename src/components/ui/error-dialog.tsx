import React from 'react';
import { AlertCircle, X, AlertTriangle, Clock, Lock, FileWarning } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './dialog';
import { Button } from './button';

export interface ErrorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  errorType?: 'duplicate' | 'timeout' | 'account' | 'general' | 'validation';
  actionLabel?: string;
  onAction?: () => void;
}

const ErrorDialog: React.FC<ErrorDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  errorType = 'general',
  actionLabel = 'Try Again',
  onAction
}) => {
  const getIcon = () => {
    switch (errorType) {
      case 'duplicate':
        return <Lock className="h-8 w-8 text-amber-500" />;
      case 'timeout':
        return <Clock className="h-8 w-8 text-blue-500" />;
      case 'account':
        return <AlertTriangle className="h-8 w-8 text-yellow-500" />;
      case 'validation':
        return <FileWarning className="h-8 w-8 text-orange-500" />;
      case 'general':
      default:
        return <AlertCircle className="h-8 w-8 text-red-500" />;
    }
  };

  const getBgColor = () => {
    switch (errorType) {
      case 'duplicate':
        return 'bg-amber-500/10';
      case 'timeout':
        return 'bg-blue-500/10';
      case 'account':
        return 'bg-yellow-500/10';
      case 'validation':
        return 'bg-orange-500/10';
      case 'general':
      default:
        return 'bg-red-500/10';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-brand-purple/20">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-full ${getBgColor()}`}>
              {getIcon()}
            </div>
            <DialogTitle>{title}</DialogTitle>
          </div>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="py-4">
          <div className={`glass-card ${getBgColor()} rounded-lg p-6 mb-4`}>
            <div className="flex justify-center mb-3">
              <div className="w-16 h-16 rounded-full bg-brand-dark-lighter/50 flex items-center justify-center">
                {getIcon()}
              </div>
            </div>
            
            <p className="text-center text-gray-200">
              {description}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {onAction && (
            <Button
              className="purple-gradient"
              onClick={onAction}
            >
              {actionLabel}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ErrorDialog; 
