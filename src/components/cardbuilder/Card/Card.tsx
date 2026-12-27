import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import React, { type FC } from 'react';
import SelectBox from 'apps/modern/components/selection/SelectBox';
import layoutManager from 'components/layoutManager';
import useCard from './useCard';
import CardWrapper from './CardWrapper';
import CardBox from './CardBox';

import type { CardOptions } from 'types/cardOptions';
import type { ItemDto } from 'types/base/models/item-dto';

interface CardProps {
    item: ItemDto;
    cardOptions: CardOptions;
}

const Card: FC<CardProps> = ({ item, cardOptions }) => {
    const { getCardWrapperProps, getCardBoxProps } = useCard({ item, cardOptions } );
    const cardWrapperProps = getCardWrapperProps();
    const cardBoxProps = getCardBoxProps();
    return (
        <CardWrapper {...cardWrapperProps}>
            <CardBox {...cardBoxProps} />
            {cardOptions.selectable && !layoutManager.tv && <SelectBox item={item as BaseItemDto} />}
        </CardWrapper>
    );
};

export default Card;
