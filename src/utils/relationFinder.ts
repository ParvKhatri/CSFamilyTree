import type { Edge, Node } from 'reactflow';
import type { PersonData } from '../types';

export const findRelations = (
  nodes: Node<PersonData>[],
  edges: Edge[],
  startNodeId: string,
  relationQueries: string[]
): string[] => {
  const resultIds = new Set<string>();
  const nodesMap = new Map(nodes.map(n => [n.id, n]));

  const getNodeAge = (id: string): number | null => {
    const node = nodesMap.get(id);
    if (!node) return null;
    if (node.data.age) {
      const a = parseInt(node.data.age, 10);
      if (!isNaN(a)) return a;
    }
    if (node.data.birthdate) {
      const year = new Date(node.data.birthdate).getFullYear();
      if (!isNaN(year)) return new Date().getFullYear() - year;
    }
    return null;
  };

  const getGender = (id: string): 'Male' | 'Female' | 'Other' => {
    return nodesMap.get(id)?.data.gender || 'Male';
  };

  // 1. Raw direct parent-child, sibling, and partner adjacency
  const directParentsOf = new Map<string, Set<string>>(); // childId -> Set<parentId>
  const directChildrenOf = new Map<string, Set<string>>(); // parentId -> Set<childId>
  const directSiblingsOf = new Map<string, Set<string>>(); // id -> Set<siblingId>
  const directPartnersOf = new Map<string, Set<string>>(); // id -> Set<partnerId>

  nodes.forEach(n => {
    directParentsOf.set(n.id, new Set());
    directChildrenOf.set(n.id, new Set());
    directSiblingsOf.set(n.id, new Set());
    directPartnersOf.set(n.id, new Set());
  });

  edges.forEach(edge => {
    const rel = edge.data?.relation || '';
    const src = edge.source;
    const tgt = edge.target;

    if (!nodesMap.has(src) || !nodesMap.has(tgt)) return;

    // Parent -> Child edges (Parent is source, Child is target)
    if (['Parent', 'Father', 'Mother', 'Son', 'Daughter', 'Child'].includes(rel)) {
      directParentsOf.get(tgt)?.add(src);
      directChildrenOf.get(src)?.add(tgt);
    } 
    // Sibling edges (bidirectional)
    else if (['Sibling', 'Brother', 'Sister'].includes(rel)) {
      directSiblingsOf.get(src)?.add(tgt);
      directSiblingsOf.get(tgt)?.add(src);
    }
    // Partner edges (bidirectional)
    else if (['Partner', 'Wife', 'Husband'].includes(rel)) {
      directPartnersOf.get(src)?.add(tgt);
      directPartnersOf.get(tgt)?.add(src);
    }
  });

  // Partners share children: If P is a direct parent of C, any partner of P is also a parent of C
  directParentsOf.forEach((parents, childId) => {
    const spouseParents = new Set<string>();
    parents.forEach(p => {
      directPartnersOf.get(p)?.forEach(spouse => {
        spouseParents.add(spouse);
      });
    });
    spouseParents.forEach(spouse => {
      parents.add(spouse);
      directChildrenOf.get(spouse)?.add(childId);
    });
  });

  // Any two people sharing ANY direct parent are siblings
  directChildrenOf.forEach((children) => {
    const arr = Array.from(children);
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        directSiblingsOf.get(arr[i])?.add(arr[j]);
        directSiblingsOf.get(arr[j])?.add(arr[i]);
      }
    }
  });

  // 2. Transitive Sibling Clusters (Connected components via BFS)
  const visited = new Set<string>();
  const siblingClusterOf = new Map<string, Set<string>>();

  nodes.forEach(n => {
    if (visited.has(n.id)) return;
    const cluster = new Set<string>();
    const queue = [n.id];
    visited.add(n.id);

    while (queue.length > 0) {
      const cur = queue.shift()!;
      cluster.add(cur);
      const sibs = directSiblingsOf.get(cur);
      if (sibs) {
        sibs.forEach(s => {
          if (!visited.has(s)) {
            visited.add(s);
            queue.push(s);
          }
        });
      }
    }

    cluster.forEach(id => {
      siblingClusterOf.set(id, cluster);
    });
  });

  // 3. Consolidated Parent & Child Resolution through Sibling Clusters
  // All siblings share all parents and their partners!
  const allParentsOf = (id: string): string[] => {
    const cluster = siblingClusterOf.get(id) || new Set([id]);
    const parents = new Set<string>();
    cluster.forEach(sibId => {
      directParentsOf.get(sibId)?.forEach(p => {
        parents.add(p);
        directPartnersOf.get(p)?.forEach(sp => parents.add(sp));
      });
    });
    return Array.from(parents).filter(pId => pId !== id);
  };

  const getFathers = (id: string): string[] => {
    return allParentsOf(id).filter(pid => getGender(pid) === 'Male' || !nodesMap.has(pid));
  };

  const getMothers = (id: string): string[] => {
    return allParentsOf(id).filter(pid => getGender(pid) === 'Female');
  };

  // All children of id OR partner of id, including their entire sibling cluster!
  const allChildrenOf = (id: string): string[] => {
    const children = new Set<string>();
    const partners = directPartnersOf.get(id) || new Set();
    const parentSources = [id, ...Array.from(partners)];

    parentSources.forEach(pId => {
      directChildrenOf.get(pId)?.forEach(childId => {
        // Add the child and ALL members of this child's sibling cluster!
        const cluster = siblingClusterOf.get(childId) || new Set([childId]);
        cluster.forEach(c => children.add(c));
      });
    });
    return Array.from(children);
  };

  const getSons = (id: string): string[] => {
    return allChildrenOf(id).filter(cid => getGender(cid) === 'Male' || getGender(cid) === 'Other');
  };

  const getDaughters = (id: string): string[] => {
    return allChildrenOf(id).filter(cid => getGender(cid) === 'Female');
  };

  // Siblings of id (excluding id itself)
  const getSiblings = (id: string): string[] => {
    const cluster = siblingClusterOf.get(id);
    if (!cluster) return [];
    return Array.from(cluster).filter(cid => cid !== id);
  };

  const getBrothers = (id: string): string[] => {
    return getSiblings(id).filter(sid => getGender(sid) === 'Male' || getGender(sid) === 'Other');
  };

  const getSisters = (id: string): string[] => {
    return getSiblings(id).filter(sid => getGender(sid) === 'Female');
  };

  const getPartners = (id: string): string[] => {
    return Array.from(directPartnersOf.get(id) || []);
  };

  // Evaluation of Relation Queries
  relationQueries.forEach(relationQuery => {
    let found: string[] = [];
    const query = relationQuery.toLowerCase().replace(/[\s_-]+/g, '');

    switch (query) {
      case 'brother': {
        found = getBrothers(startNodeId);
        break;
      }
      case 'sister': {
        found = getSisters(startNodeId);
        break;
      }
      case 'father':
      case 'pita':
      case 'pitaji': {
        found = getFathers(startNodeId);
        break;
      }
      case 'mother':
      case 'mata':
      case 'mataji':
      case 'maa': {
        found = getMothers(startNodeId);
        break;
      }
      case 'partner':
      case 'spouse': {
        found = getPartners(startNodeId);
        break;
      }
      case 'husband':
      case 'pati': {
        found = getPartners(startNodeId).filter(pid => getGender(pid) === 'Male');
        break;
      }
      case 'wife':
      case 'patni': {
        found = getPartners(startNodeId).filter(pid => getGender(pid) === 'Female');
        break;
      }
      case 'beta':
      case 'son': {
        found = getSons(startNodeId);
        break;
      }
      case 'beti':
      case 'daughter': {
        found = getDaughters(startNodeId);
        break;
      }
      case 'chacha': {
        // Father's younger brothers
        const fathers = getFathers(startNodeId);
        const matches = new Set<string>();
        fathers.forEach(f => {
          const fAge = getNodeAge(f);
          getBrothers(f).forEach(b => {
            const bAge = getNodeAge(b);
            if (fAge === null || bAge === null || bAge < fAge) {
              matches.add(b);
            }
          });
        });
        found = Array.from(matches);
        break;
      }
      case 'tau': {
        // Father's older brothers
        const fathers = getFathers(startNodeId);
        const matches = new Set<string>();
        fathers.forEach(f => {
          const fAge = getNodeAge(f);
          getBrothers(f).forEach(b => {
            const bAge = getNodeAge(b);
            if (fAge !== null && bAge !== null && bAge >= fAge) {
              matches.add(b);
            }
          });
        });
        found = Array.from(matches);
        break;
      }
      case 'bua': {
        // Father's sisters
        const fathers = getFathers(startNodeId);
        const buas = new Set<string>();
        fathers.forEach(f => {
          getSisters(f).forEach(s => buas.add(s));
        });
        found = Array.from(buas);
        break;
      }
      case 'fufa': {
        // Bua's husbands
        const fathers = getFathers(startNodeId);
        const fufas = new Set<string>();
        fathers.forEach(f => {
          getSisters(f).forEach(bua => {
            getPartners(bua).forEach(p => fufas.add(p));
          });
        });
        found = Array.from(fufas);
        break;
      }
      case 'mama': {
        // Mother's brothers & Sons of Nana/Nani
        const mothers = getMothers(startNodeId);
        const mamas = new Set<string>();
        mothers.forEach(m => {
          getBrothers(m).forEach(b => mamas.add(b));
          allParentsOf(m).forEach(gp => {
            getSons(gp).forEach(son => {
              if (son !== startNodeId && !mothers.includes(son)) {
                mamas.add(son);
              }
            });
          });
        });
        found = Array.from(mamas);
        break;
      }
      case 'mami': {
        // Mama's wives
        const mothers = getMothers(startNodeId);
        const mamis = new Set<string>();
        mothers.forEach(m => {
          const mamas = new Set<string>(getBrothers(m));
          allParentsOf(m).forEach(gp => {
            getSons(gp).forEach(son => {
              if (son !== startNodeId && !mothers.includes(son)) mamas.add(son);
            });
          });
          mamas.forEach(mama => {
            getPartners(mama).filter(p => getGender(p) === 'Female').forEach(w => mamis.add(w));
          });
        });
        found = Array.from(mamis);
        break;
      }
      case 'mausi': {
        // Mother's sisters & Daughters of Nana/Nani
        const mothers = getMothers(startNodeId);
        const mausis = new Set<string>();
        mothers.forEach(m => {
          getSisters(m).forEach(s => mausis.add(s));
          allParentsOf(m).forEach(gp => {
            getDaughters(gp).forEach(d => {
              if (d !== m && !mothers.includes(d)) {
                mausis.add(d);
              }
            });
          });
        });
        found = Array.from(mausis);
        break;
      }
      case 'mosa': {
        // Mausi's husbands
        const mothers = getMothers(startNodeId);
        const mosas = new Set<string>();
        mothers.forEach(m => {
          const mausis = new Set<string>(getSisters(m));
          allParentsOf(m).forEach(gp => {
            getDaughters(gp).forEach(d => {
              if (d !== m && !mothers.includes(d)) mausis.add(d);
            });
          });
          mausis.forEach(mausi => {
            getPartners(mausi).filter(p => getGender(p) === 'Male').forEach(h => mosas.add(h));
          });
        });
        found = Array.from(mosas);
        break;
      }
      case 'dada': {
        const fathers = getFathers(startNodeId);
        const dadas = new Set<string>();
        fathers.forEach(f => getFathers(f).forEach(d => dadas.add(d)));
        found = Array.from(dadas);
        break;
      }
      case 'dadi': {
        const fathers = getFathers(startNodeId);
        const dadis = new Set<string>();
        fathers.forEach(f => {
          getMothers(f).forEach(d => dadis.add(d));
          getFathers(f).forEach(dada => {
            getPartners(dada).filter(p => getGender(p) === 'Female').forEach(d => dadis.add(d));
          });
        });
        found = Array.from(dadis);
        break;
      }
      case 'nana': {
        // Mother's fathers
        const mothers = getMothers(startNodeId);
        const nanas = new Set<string>();
        mothers.forEach(m => {
          getFathers(m).forEach(n => nanas.add(n));
        });
        found = Array.from(nanas);
        break;
      }
      case 'nani': {
        // Mother's mothers
        const mothers = getMothers(startNodeId);
        const nanis = new Set<string>();
        mothers.forEach(m => {
          getMothers(m).forEach(n => nanis.add(n));
          getFathers(m).forEach(nana => {
            getPartners(nana).filter(p => getGender(p) === 'Female').forEach(n => nanis.add(n));
          });
        });
        found = Array.from(nanis);
        break;
      }
      case 'pardada': {
        const fathers = getFathers(startNodeId);
        const pardadas = new Set<string>();
        fathers.forEach(f => {
          getFathers(f).forEach(dada => {
            getFathers(dada).forEach(pd => pardadas.add(pd));
          });
        });
        found = Array.from(pardadas);
        break;
      }
      case 'pota': {
        // Son's sons
        const potas = new Set<string>();
        getSons(startNodeId).forEach(s => {
          getSons(s).forEach(p => potas.add(p));
        });
        found = Array.from(potas);
        break;
      }
      case 'poti': {
        // Son's daughters
        const potis = new Set<string>();
        getSons(startNodeId).forEach(s => {
          getDaughters(s).forEach(p => potis.add(p));
        });
        found = Array.from(potis);
        break;
      }
      case 'cousin':
      case 'cousinbrother':
      case 'cousinsister': {
        // Uncles and Aunts (Father's siblings & Mother's siblings)
        const unclesAunts = new Set<string>();
        getFathers(startNodeId).forEach(f => {
          getSiblings(f).forEach(s => unclesAunts.add(s));
        });
        getMothers(startNodeId).forEach(m => {
          getSiblings(m).forEach(s => unclesAunts.add(s));
        });

        // All children of uncles/aunts, and ALL their siblings!
        const cousinSet = new Set<string>();
        unclesAunts.forEach(ua => {
          allChildrenOf(ua).forEach(cId => {
            if (cId !== startNodeId) {
              cousinSet.add(cId);
            }
          });
        });

        if (query === 'cousinbrother') {
          found = Array.from(cousinSet).filter(cid => getGender(cid) === 'Male' || getGender(cid) === 'Other');
        } else if (query === 'cousinsister') {
          found = Array.from(cousinSet).filter(cid => getGender(cid) === 'Female');
        } else {
          found = Array.from(cousinSet);
        }
        break;
      }
      default: break;
    }

    found.forEach(id => resultIds.add(id));
  });

  return Array.from(resultIds);
};

// Calculates relation string from Node A to Node B (for map tooltip and member view)
export const determineRelationLabel = (
  nodes: Node<PersonData>[],
  edges: Edge[],
  startNodeId: string,
  targetNodeId: string
): string => {
  if (startNodeId === targetNodeId) return 'Primary Person';
  
  const allRelTypes = [
    'Father', 'Mother', 'Brother', 'Sister', 'Husband', 'Wife', 'Partner',
    'Son', 'Daughter', 'Beta', 'Beti',
    'CousinBrother', 'CousinSister', 'Cousin', 
    'Mama', 'Mami', 'Nana', 'Nani', 'Chacha', 'Tau', 'Bua', 
    'Fufa', 'Mosa', 'Mausi', 'Pota', 'Poti', 
    'Dada', 'Dadi', 'Pardada'
  ];

  for (const rel of allRelTypes) {
    const foundIds = findRelations(nodes, edges, startNodeId, [rel]);
    if (foundIds.includes(targetNodeId)) {
      return rel;
    }
  }

  return 'Relative';
};
