import type { Node } from 'reactflow';

export type Gender = 'Male' | 'Female' | 'Other';

export interface PersonData {
  name: string;
  gotra?: string;
  gender: Gender;
  age: string;
  address: string;
  birthdate: string;
  deathdate?: string;
  mainImage: string;
  additionalImages: string[];
  bodyDescription: string;
  latitude?: string;
  longitude?: string;
  onAddRelation?: (nodeId: string, relationType: RelationType, direction: 'top' | 'bottom' | 'left' | 'right') => void;
  onEdit?: (nodeId: string) => void;
  onView?: (nodeId: string) => void;
  onSetPrimary?: (nodeId: string) => void;
  onNodeClick?: (nodeId: string) => void;
  onTourAction?: (action: 'click-node' | 'top-plus' | 'bottom-plus' | 'side-plus' | 'view-node') => void;
  allowedTourAction?: 'click-node' | 'top-plus' | 'bottom-plus' | 'side-plus' | 'view-node' | 'any';
  isTourTarget?: boolean;
  isTarget?: boolean;
  isFaded?: boolean;
  isPrimary?: boolean;
}

export type RelationType = 
  | 'Parent' 
  | 'Child' 
  | 'Sibling'
  | 'Brother' 
  | 'Sister'
  | 'Mother'
  | 'Father'
  | 'Son'
  | 'Daughter';

export type PersonNode = Node<PersonData>;
