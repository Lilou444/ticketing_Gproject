import { Request, Response, NextFunction } from 'express';

// Middleware d'authentification simplifié pour le POC
// En production, implémenter JWT ou OAuth2
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const userRole = req.headers['x-user-role'] as string | undefined;
  const userId = req.headers['x-user-id'] as string | undefined;

  // Pour le POC, on accepte tous les rôles valides
  const validRoles = ['ADMIN', 'PLANIFICATEUR', 'TECHNICIEN'];

  if (!userRole || !validRoles.includes(userRole)) {
    // En mode développement, on passe quand même
    if (process.env.NODE_ENV !== 'production') {
      next();
      return;
    }

    res.status(401).json({
      success: false,
      error: { message: 'Non authentifié. Rôle requis.' },
    });
    return;
  }

  // Attacher le rôle à la requête pour utilisation dans les routes
  (req as Request & { userRole?: string; userId?: string }).userRole = userRole;
  (req as Request & { userRole?: string; userId?: string }).userId = userId;

  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const role = (req as Request & { userRole?: string }).userRole;

  if (role !== 'ADMIN' && process.env.NODE_ENV === 'production') {
    res.status(403).json({
      success: false,
      error: { message: 'Accès refusé. Rôle ADMIN requis.' },
    });
    return;
  }

  next();
}
