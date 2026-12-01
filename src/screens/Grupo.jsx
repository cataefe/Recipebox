import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { groupsApi } from '../lib/groups'
import { recipesApi } from '../lib/recipes'
import { Diamond, RoundButton, Screen, Spinner } from '../components/ui'
import { Avatars, EmptyNote, NameSheet, RecipeCard } from '../components/Cards'
import { IconBack, IconPencil, IconUsers } from '../components/Icons'
import NotFound from './NotFound'

/** Detalle de un grupo (maqueta: muestra algunas de tus recetas como ejemplo). */
export default function Grupo() {
  const { id } = useParams()
  const [group, setGroup] = useState(undefined)
  const [recipes, setRecipes] = useState(null)
  const [renaming, setRenaming] = useState(false)

  useEffect(() => {
    groupsApi.get(id).then(setGroup)
    recipesApi
      .list()
      .then(setRecipes)
      .catch(() => setRecipes([]))
  }, [id])

  if (group === undefined)
    return (
      <Screen>
        <Spinner />
      </Screen>
    )
  if (!group) return <NotFound />

  const shown = (recipes ?? []).slice(0, Math.min(group.recipes, 4))

  const rename = async (name) => {
    setGroup(await groupsApi.rename(group.id, name))
    setRenaming(false)
  }

  return (
    <Screen>
      <div className="flex-1 overflow-y-auto pb-8">
        <div className={`relative mx-3 mt-3 overflow-clip rounded-[34px] p-[18px] ${group.color}`}>
          <Diamond className="top-10 right-8" size={90} radius={18} alpha={0.35} />
          <div className="relative flex justify-between">
            <RoundButton to="/recetario?vista=grupos" label="Volver a Mis grupos" white>
              <IconBack />
            </RoundButton>
            <RoundButton onClick={() => setRenaming(true)} label="Cambiar nombre del grupo" white>
              <IconPencil size={19} w={2.2} extra />
            </RoundButton>
          </div>
          <div className="relative mt-6 flex flex-col gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
              <IconUsers size={16} />
              Grupo · {group.members.length} {group.members.length === 1 ? 'integrante' : 'integrantes'}
            </span>
            <h1 className="m-0 text-[28px] leading-[1.05] font-extrabold tracking-[-0.02em]">{group.name}</h1>
            <Avatars names={group.members} max={6} />
          </div>
        </div>

        <p className="mx-5 mt-4 rounded-2xl bg-crema px-4 py-3 text-sm font-semibold text-[#5B5420]">
          Vista previa: pronto podrás invitar a otras personas con un link y compartir recetas en este grupo.
        </p>

        <h2 className="m-0 px-5 pt-5 pb-3 text-[20px] font-extrabold">Recetas del grupo</h2>
        {!recipes ? (
          <div className="flex py-10">
            <Spinner />
          </div>
        ) : shown.length === 0 ? (
          <EmptyNote title="Este grupo aún no tiene recetas" />
        ) : (
          <div className="flex flex-col gap-3.5 px-5">
            {shown.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        )}
      </div>

      {renaming && (
        <NameSheet
          title="Nombre del grupo"
          label="Nombre"
          initial={group.name}
          submitLabel="Guardar"
          onSubmit={rename}
          onClose={() => setRenaming(false)}
        />
      )}
    </Screen>
  )
}
